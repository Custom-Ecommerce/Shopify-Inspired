import { z } from "zod";
import { WireArticle, WirePage } from "./content-wire";
import { WireProductDetail, WireProductReviewsEnvelope } from "./wire";
import type { MockFixtures } from "./mock";

/*
 * Sprint 11 (S11-B3, EP-35.US02.T06): the contract of a theme's demo catalogue (MockFixtures), built from the SAME zod schemas the remote transport
 * applies to the seller backend's answers. So a theme designed in the Theme Lab on fake data, or shown on its demo host, gets exactly the shapes a live
 * store gets: a field a live store never sends, or one it always sends but the fixtures miss, fails here and not in front of a shopper.
 */

const WireReview = WireProductReviewsEnvelope.shape.data.shape.reviews.element;

export const mockFixturesSchema = z.object({
  products: z.array(WireProductDetail).min(1, "a demo needs at least one product"),
  reviews: z.record(z.string().min(1), z.array(WireReview)).optional(),
  articles: z.array(WireArticle).optional(),
  pages: z.array(WirePage).optional(),
  // S11-B6b: opt-in demo delivery charging (MockFixtures.delivery). Not a live wire field.
  delivery: z.object({ freeOver: z.number().int().min(0).nullable() }).optional(),
  // S11-B7: sample orders a demo starts with (MockFixtures.orders). Only what a look-up needs is checked here.
  orders: z.array(z.object({ orderId: z.string().min(1), phone: z.string().min(1), status: z.string().min(1) }).passthrough()).optional(),
});

export type MockFixturesProblem = { path: string; message: string };

/** The problems of a fixtures object, path by path; empty when it has the live shape. Also checks that slugs and ids are unique and reviews name a product. */
export function mockFixturesProblems(fixtures: MockFixtures | unknown): MockFixturesProblem[] {
  const parsed = mockFixturesSchema.safeParse(fixtures);
  if (!parsed.success) return parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
  const problems: MockFixturesProblem[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  parsed.data.products.forEach((product, index) => {
    if (ids.has(product.id)) problems.push({ path: "products." + index + ".id", message: "duplicate product id " + product.id });
    if (slugs.has(product.slug)) problems.push({ path: "products." + index + ".slug", message: "duplicate product slug " + product.slug });
    ids.add(product.id);
    slugs.add(product.slug);
  });
  for (const slug of Object.keys(parsed.data.reviews ?? {})) {
    if (!slugs.has(slug)) problems.push({ path: "reviews." + slug, message: "reviews for a product that is not in the fixtures" });
  }
  return problems;
}
