import { fileURLToPath } from "node:url";

// S11-B9d1: stands in for a theme's own stylesheet import, so only the active theme's CSS is loaded (components/theme-stylesheet.tsx).
const NO_CSS = fileURLToPath(new URL("./components/theme-css/none.css", import.meta.url));

// Sprint 15 phase 3: pictures the admin uploads for the marketing site come from Cloudinary (res.cloudinary.com, above) or from a host the operator names here
// (the same list the admin backend accepts at publish, SITE_CONTENT_IMAGE_HOSTS, comma separated). Anything else is refused by the image optimizer.
const EXTRA_IMAGE_HOSTS = (process.env.SITE_CONTENT_IMAGE_HOSTS ?? "")
  .split(",")
  .map((host) => host.trim().toLowerCase())
  .filter((host) => /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host) && host !== "res.cloudinary.com");

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { webpack }) {
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(/^\.\/styles\/[a-z0-9-]+\.css$/, (resource) => {
        if (/[\\/]themes[\\/][a-z0-9-]+[\\/]src$/.test(resource.context)) resource.request = NO_CSS;
      }),
    );
    return config;
  },
  // Sprint 15 phase 4: an address that matches no page gets the marketing site's own 404. "fallback" runs only after every page route has been tried. A store's
  // addresses were already rewritten to /tenant/... by the middleware and are left alone, as are the API, Next's own files and anything with a file extension.
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/:path((?!tenant/|api/|_next/)[^.]+)", destination: "/page-not-found" }] };
  },
  // Phase 5: the platform's font files live in a versioned folder (a changed file gets a new one), so a browser may keep them for a year.
  async headers() {
    return [{ source: "/mz-fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  allowedDevOrigins: ["*.localhost", "localhost"],
  // The shared workspace package ships TypeScript source (see its package.json `exports`).
  transpilePackages: [
    "@markaz/contracts",
    "@markaz/design-tokens",
    "@markaz/notifications",
    "@markaz/platform-kit",
    "@markaz/storefront-data",
    "@markaz/storefront-theme-kit",
    "@markaz/theme-stiletto",
    "@markaz/theme-milli",
    "@markaz/theme-rang",
    "@markaz/theme-noor",
  ],
  images: {
    // Tenant product and store media is served from Cloudinary (F15).
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      ...EXTRA_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
    ],
  },
};

export default nextConfig;
/* @theme-integration-patch:next-config */
