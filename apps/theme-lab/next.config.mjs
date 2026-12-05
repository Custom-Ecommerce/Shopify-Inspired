import { fileURLToPath } from "node:url";

// Stands in for a theme's own stylesheet import, so the lab loads only the shown theme's CSS (components/theme-stylesheet.tsx).
const NO_CSS = fileURLToPath(new URL("./components/theme-css/none.css", import.meta.url));

/**
 * The Theme Lab (S11-B4, D-126). Local only: port 3100, never deployed. No remote image host is allowed, so a theme that tries to load a remote
 * picture through next/image fails loudly here instead of quietly calling the network; the lab's own pictures are generated SVG data URIs.
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  transpilePackages: [
    "@markaz/contracts",
    "@markaz/platform-kit",
    "@markaz/storefront-data",
    "@markaz/storefront-theme-kit",
    "@markaz/theme-stiletto",
    "@markaz/theme-milli",
    "@markaz/theme-rang",
    "@markaz/theme-noor",
  ],
  images: {
    // Data URIs and local files only; nothing is fetched or optimised from a remote host.
    unoptimized: true,
    remotePatterns: [],
  },
  // The lab sends no telemetry and has no production output to keep.
  poweredByHeader: false,
  webpack(config, { webpack }) {
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(/^\.\/styles\/[a-z0-9-]+\.css$/, (resource) => {
        if (/[\\/]themes[\\/][a-z0-9-]+[\\/]src$/.test(resource.context)) resource.request = NO_CSS;
      }),
    );
    return config;
  },
};

export default nextConfig;
