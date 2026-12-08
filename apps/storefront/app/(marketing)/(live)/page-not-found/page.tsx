import { notFound } from "next/navigation";

/**
 * Where an address that matches no page of the platform host is rewritten to (next.config.mjs, "fallback"): it answers 404 with the marketing site's own page.
 * A store's addresses (/tenant/...) are not rewritten here.
 */
export default function PageNotFound(): never {
  notFound();
}
