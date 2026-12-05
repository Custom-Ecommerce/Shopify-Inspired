import { storePaths } from "@markaz/storefront-data";
import type { LabCatalogue } from "./fake-data";

/** One page of the lab's page list. */
export interface LabPage {
  id: string;
  label: string;
  path: string;
}

/**
 * Every store page a theme renders, with the catalogue's edge cases picked out (a long name, Urdu, sold out, no picture, ten pictures). The ids are file
 * names for the screenshot script. Pure.
 */
export function labPages(catalogue: LabCatalogue): LabPage[] {
  const products = catalogue.fixtures.products;
  const byTitle = (part: string) => products.find((product) => product.title.includes(part)) ?? products[0];
  const productPage = (id: string, label: string, slug: string | undefined): LabPage[] => (slug ? [{ id, label, path: storePaths.product(slug) }] : []);
  const article = catalogue.fixtures.articles?.[0];
  return [
    { id: "home", label: "Home", path: "/" },
    { id: "catalog", label: "All products", path: storePaths.catalog },
    ...productPage("product", "Product", products[0]?.slug),
    ...productPage("product-long-name", "Product: very long name", byTitle("Extra Long")?.slug),
    ...productPage("product-urdu", "Product: Urdu name", products.find((product) => /[؀-ۿ]/.test(product.title))?.slug),
    ...productPage("product-sold-out", "Product: sold out", byTitle("Sold Out")?.slug),
    ...productPage("product-no-image", "Product: no picture", byTitle("No Picture")?.slug),
    ...productPage("product-ten-images", "Product: ten pictures, many variants", byTitle("Ten Picture")?.slug),
    { id: "search", label: "Search", path: storePaths.searchFor("lawn") },
    { id: "search-empty", label: "Search: no results", path: storePaths.searchFor("zzzz") },
    { id: "collections", label: "Collections", path: storePaths.collections },
    { id: "collection", label: "Collection", path: storePaths.collection("lawn") },
    { id: "cart", label: "Cart", path: storePaths.cart },
    { id: "checkout", label: "Checkout", path: storePaths.checkout },
    { id: "order", label: "Order confirmation", path: storePaths.order(catalogue.orders[0]?.orderId ?? "ORD-LAB00001") },
    { id: "track", label: "Track order", path: storePaths.track() },
    { id: "blog", label: "Blog", path: storePaths.blog },
    ...(article ? [{ id: "article", label: "Blog post", path: storePaths.article(article.slug) }] : []),
    { id: "page-about", label: "Page: About", path: storePaths.page("about") },
    { id: "favourites", label: "Favourites", path: storePaths.favourites },
    { id: "feedback", label: "Review form", path: storePaths.feedback() },
    { id: "not-found", label: "Not found", path: "/lab-page-that-does-not-exist" },
  ];
}
