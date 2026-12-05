import { TransportUnavailableError } from "../transport/errors";
import type { TransportUnavailableReason } from "../transport/errors";
import type { StorefrontTransport } from "../transport/types";
import { toArticleCardVM } from "../domain/content";
import type { ArticleCardVM } from "../domain/content";
import { toCategoryVMs } from "../view-models/chrome";
import type { HomePageProps } from "../view-models/pages";
import { toProductCardVM } from "../view-models/product-card";
import { loadAllProducts } from "./all-products";

export type HomePageData =
  | { status: "ok"; data: HomePageProps }
  | { status: "unavailable"; reason: TransportUnavailableReason };

const FEATURED_COUNT = 8;
const PICKS_COUNT = 8;
const ARTICLE_COUNT = 3;

/** The newest articles, or none. A blog that cannot be read must never take the home page down. */
async function latestArticles(transport: StorefrontTransport): Promise<ArticleCardVM[]> {
  if (!transport.listArticles) return [];
  try {
    return (await transport.listArticles(1, ARTICLE_COUNT)).items.slice(0, ARTICLE_COUNT).map(toArticleCardVM);
  } catch {
    return [];
  }
}

/**
 * Home page data. "featured" is the best-rated products; ties keep the backend's order (newest first). "picks" are the products the seller marked
 * to feature (S11-B9d1). Categories and the whole list are included for themes that group by category.
 */
export async function loadHomePage(transport: StorefrontTransport): Promise<HomePageData> {
  try {
    const [categories, products, articles] = await Promise.all([transport.listCategories(), loadAllProducts(transport), latestArticles(transport)]);
    const cards = products.map((p) => toProductCardVM(p));
    const featured = cards
      .map((card, index) => ({ card, index }))
      .sort((a, b) => (b.card.rating?.average ?? 0) - (a.card.rating?.average ?? 0) || a.index - b.index)
      .slice(0, FEATURED_COUNT)
      .map((entry) => entry.card);
    const picks = cards.filter((_, index) => products[index]?.featured === true).slice(0, PICKS_COUNT);
    return { status: "ok", data: { featured, categories: toCategoryVMs(categories, products), products: cards, ...(articles.length > 0 ? { articles } : {}), ...(picks.length > 0 ? { picks } : {}) } };
  } catch (error) {
    if (error instanceof TransportUnavailableError) return { status: "unavailable", reason: error.reason };
    throw error;
  }
}
