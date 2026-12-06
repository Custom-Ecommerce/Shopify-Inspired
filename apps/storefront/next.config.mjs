import { fileURLToPath } from "node:url";

// S11-B9d1: stands in for a theme's own stylesheet import, so only the active theme's CSS is loaded (components/theme-stylesheet.tsx).
const NO_CSS = fileURLToPath(new URL("./components/theme-css/none.css", import.meta.url));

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
    ],
  },
};

export default nextConfig;
/* @theme-integration-patch:next-config */
