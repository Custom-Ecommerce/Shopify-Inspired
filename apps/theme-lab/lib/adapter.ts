import type { MockFixtures, StorefrontProductDetail } from "@markaz/storefront-data";
import { createMockTransport, createRemoteTransport, TransportUnavailableError } from "@markaz/storefront-data/server";
import type { StorefrontTransport } from "@markaz/storefront-data/server";
import { LAB_DATA_SOURCE, LAB_REMOTE, LAB_SEED, type LabDataSource } from "../lab.config";
import { generateLabCatalogue, type LabCatalogue } from "./fake-data";
import { withMilliPhotos } from "./milli-photos";
import { withNoorPhotos } from "./noor-photos";
import { withRangPhotos } from "./rang-photos";
import type { DataState } from "./settings";

/*
 * Sprint 11 (S11-B4, EP-35.US03.T02): the Theme Lab's ThemeDataAdapter. A THIN switch around the existing storefront-data transports, not a second data
 * model: the mock side is createMockTransport over the seeded MockFixtures, the remote side is createRemoteTransport (S11-B9). Pages load through the same
 * storefront-data/server loaders the storefront uses, so a theme gets the same view-model props on either side.
 */

export interface ThemeDataAdapter {
  source: LabDataSource;
  /** The server transport the loaders read through. */
  transport: StorefrontTransport;
  /** The fixtures the browser's StorefrontProvider runs the cart and orders on (mock only; null for remote, which uses the BFF). */
  clientFixtures: MockFixtures | null;
  catalogue: LabCatalogue;
}

/** How long the "slow" state waits before every read. */
export const SLOW_MS = 1500;

/** The fixtures of a data state: normal, empty (no products, no posts), sold out (everything out of stock). error and slow change the transport. */
export function fixturesForState(fixtures: MockFixtures, state: DataState): MockFixtures {
  if (state === "empty") return { products: [], reviews: {}, articles: [], pages: [] };
  if (state === "sold-out") {
    const soldOut = (product: StorefrontProductDetail): StorefrontProductDetail => ({
      ...product,
      stockStatus: "out_of_stock",
      variants: product.variants.map((variant) => ({ ...variant, availability: "out_of_stock", onlyLeft: null })),
    });
    return { ...fixtures, products: fixtures.products.map(soldOut) };
  }
  return fixtures;
}

const READS = ["getProducts", "getProduct", "listCategories", "listProducts", "listArticles", "getArticle", "listPages", "getPage", "getProductReviews", "getProductsByIds"] as const;

/** A transport for the error and slow states: every read fails as unreachable (the pages show the theme's Unavailable), or waits first. */
export function transportForState(transport: StorefrontTransport, state: DataState, wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms))): StorefrontTransport {
  if (state !== "error" && state !== "slow") return transport;
  const wrapped: Record<string, unknown> = { ...transport };
  for (const name of READS) {
    const read = (transport as unknown as Record<string, unknown>)[name];
    if (typeof read !== "function") continue;
    wrapped[name] = async (...args: unknown[]) => {
      if (state === "error") throw new TransportUnavailableError("network", "Theme Lab: the error state makes every read fail.");
      await wait(SLOW_MS);
      return (read as (...a: unknown[]) => unknown).apply(transport, args);
    };
  }
  return wrapped as unknown as StorefrontTransport;
}

const catalogues = new Map<number, LabCatalogue>();
/** The catalogue of a seed, built once per process (it is deterministic, so a cache changes nothing). */
export function labCatalogue(seed: number = LAB_SEED): LabCatalogue {
  const cached = catalogues.get(seed);
  if (cached) return cached;
  const built = generateLabCatalogue(seed);
  catalogues.set(seed, built);
  return built;
}

/** A theme whose demo has its own pictures. Applied only when that theme is shown, so no other theme loads them. */
const PICTURES: Record<string, (catalogue: LabCatalogue) => LabCatalogue> = { milli: withMilliPhotos, rang: withRangPhotos, noor: withNoorPhotos };

/** The adapter for a data source and a state. `source` defaults to the ONE config value in lab.config.ts. */
export function createThemeDataAdapter(state: DataState, source: LabDataSource = LAB_DATA_SOURCE, theme?: string): ThemeDataAdapter {
  const catalogue = theme && PICTURES[theme] ? PICTURES[theme](labCatalogue()) : labCatalogue();
  if (source === "remote") {
    // S11-B9: the real seller backend. Written now, switched on only by changing LAB_DATA_SOURCE.
    const transport = createRemoteTransport({ baseUrl: LAB_REMOTE.baseUrl, storeId: LAB_REMOTE.storeId, mode: "http" });
    return { source, transport: transportForState(transport, state), clientFixtures: null, catalogue };
  }
  const fixtures = fixturesForState(catalogue.fixtures, state);
  return { source, transport: transportForState(createMockTransport(fixtures), state), clientFixtures: fixtures, catalogue };
}
