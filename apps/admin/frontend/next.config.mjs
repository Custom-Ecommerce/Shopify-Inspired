/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig = {
  poweredByHeader: false,
  // S11-B9c: storefront-data only for its platform banner component (the console's preview is the storefront's own bar).
  transpilePackages: ['@markaz/contracts', '@markaz/platform-kit', '@markaz/storefront-data', '@markaz/design-tokens'],
  async headers() {
    // Phase 5: the platform's font files live in a versioned folder (a changed file gets a new one), so a browser may keep them for a year.
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/mz-fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};

export default nextConfig;
