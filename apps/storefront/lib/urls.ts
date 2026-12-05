export function getSellerPortalUrl(path = ""): string {
  const baseUrl = process.env.SELLER_PORTAL_URL || "http://localhost:3002";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl.replace(/\/$/, "")}${normalizedPath}`;
}
