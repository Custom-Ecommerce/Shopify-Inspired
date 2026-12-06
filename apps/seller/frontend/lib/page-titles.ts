/**
 * Sprint 15a (round 2): the real title of every page, for the breadcrumb. The last crumb used to show the raw URL segment ("account", "abc123"); now a known page
 * has its own title, a detail page ("/products/<id>") is called what it is ("Edit product") and anything unknown falls back to the segment in Title Case, never the
 * raw slug or an id.
 */
export const LABELS: Record<string, string> = {
  "": "Overview",
  products: "Products",
  categories: "Categories",
  "online-store": "Online store",
  media: "Media",
  orders: "Orders",
  pos: "POS",
  customers: "Customers",
  blocklist: "Blocklist",
  inventory: "Inventory",
  reviews: "Reviews",
  "abandoned-carts": "Abandoned carts",
  discounts: "Discounts",
  returns: "Returns",
  referrals: "Referrals",
  broadcast: "Broadcast",
  blog: "Blog & Lookbook",
  pages: "Pages",
  inbox: "Inbox",
  support: "Support",
  store: "Store Settings",
  analytics: "Analytics",
  domain: "Domain",
  earnings: "Earnings",
  billing: "Billing & Payments",
  team: "Team",
  "api-keys": "API keys",
  account: "Account",
  new: "New",
  import: "Import",
  print: "Print",
  receipts: "Receipts",
};

/** What a segment is called when it is the id of a record, by the section it is in. */
const DETAIL: Record<string, string> = {
  products: "Edit product",
  orders: "Order details",
  customers: "Customer",
  blog: "Edit article",
  pages: "Edit page",
  support: "Ticket",
  receipts: "Receipt",
};

/** Under these sections "new" / "print" / "import" mean a specific page. */
const SPECIAL: Record<string, Record<string, string>> = {
  products: { new: "New product", import: "Import products" },
  blog: { new: "New article" },
  pages: { new: "New page" },
  support: { new: "New ticket" },
  orders: { print: "Print orders" },
};

/** Segments that are only a folder: no page of their own, so their crumb is text, not a link. */
const NO_PAGE_OF_OWN = new Set(["pos/receipts"]);

export function titleCase(slug: string): string {
  const words = slug
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export interface Crumb {
  /** The path below the store ("/products/new"). */
  rest: string;
  label: string;
  /** false for a folder without a page. */
  link: boolean;
}

/** The crumbs below the store overview for a store-relative path like "/products/abc123". */
export function crumbsFor(rest: string): Crumb[] {
  const segments = rest.split("/").filter(Boolean).map(safeDecode);
  let path = "";
  return segments.map((segment, index) => {
    path += "/" + segment;
    const parent = index > 0 ? segments[index - 1] : "";
    let label: string;
    if (index === 0) label = LABELS[segment] ?? titleCase(segment);
    else if (SPECIAL[parent]?.[segment]) label = SPECIAL[parent][segment];
    else if (segment === "receipts" && parent === "pos") label = LABELS.receipts;
    else if (DETAIL[parent] !== undefined && !(segment in LABELS)) label = DETAIL[parent];
    else label = LABELS[segment] ?? titleCase(segment);
    return { rest: path, label, link: !NO_PAGE_OF_OWN.has(segments.slice(0, index + 1).join("/")) };
  });
}
