/** The public address of a store: its own name in front of the platform's domain, as "View My Store" in the menu opens it. */
export function storeUrl(slug: string): string {
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN_URL || "localhost:3000";
  const protocol = root.includes("localhost") ? "http" : "https";
  return `${protocol}://${slug}.${root}`;
}
