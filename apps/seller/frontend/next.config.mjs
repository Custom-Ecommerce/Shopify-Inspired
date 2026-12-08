/** @type {import('next').NextConfig} */
const nextConfig = {
  // @markaz/notifications/whatsapp (wa.me links) and the phone rule it uses from @markaz/contracts/checkout ship TypeScript.
  transpilePackages: ["@markaz/core", "@markaz/notifications", "@markaz/contracts", "@markaz/platform-kit", "@markaz/design-tokens"],
  // S8-B4: lib/role-access.ts reads the seller capability matrix from packages/auth/src (one pure file, no imports; the package itself is server code and is not a
  // dependency of the portal), so a source file outside the app folder must be compiled.
  experimental: { externalDir: true },
  // Phase 5: the platform's font files live in a versioned folder (a changed file gets a new one), so a browser may keep them for a year.
  async headers() {
    return [{ source: '/mz-fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }];
  },
};

export default nextConfig;
