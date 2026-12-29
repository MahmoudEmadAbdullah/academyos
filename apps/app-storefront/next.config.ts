import type { NextConfig } from 'next';

const cdn = new URL(process.env.NEXT_PUBLIC_CDN_URL ?? 'http://localhost:4566/my-bucket');
function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

const dashboardOrigins = (process.env.DASHBOARD_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const baseHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Powered-By', value: 'AcademyOS' },
];

const nextConfig: NextConfig = {
  transpilePackages: ['@academyos/preview-bridge'],
  reactStrictMode: true,
  poweredByHeader: false,
  // Tenants open on <sub>.lvh.me in dev; without this Next blocks HMR and hydration there.
  allowedDevOrigins: ['*.lvh.me', 'lvh.me'],
  images: {
    remotePatterns: [
      ...(['localhost', '127.0.0.1'].includes(cdn.hostname) ? ['localhost', '127.0.0.1'] : [cdn.hostname]).map((hostname) => ({
        protocol: cdn.protocol.replace(':', '') as 'http' | 'https',
        hostname,
        // The port is part of the match: without it, local storage images return 400.
        port: cdn.port,
        pathname: `${cdn.pathname.replace(/\/+$/, '')}/**`,
      })),
    ],
    // Only on when the CDN itself is local; production keeps the SSRF protection.
    dangerouslyAllowLocalIP: isLocalHost(cdn.hostname),
  },
  experimental: {
    optimizePackageImports: ['@/themes'],
    // Tag revalidation lives in memory, so a disk cache would serve stale data after a restart.
    isrFlushToDisk: false,
    serverActions: { bodySizeLimit: '6mb' },
  },
  async headers() {
    const previewAncestors = ["'self'", ...dashboardOrigins].join(' ');

    return [
      {
        source: '/:path*',
        // Pages cannot be framed, except previews inside the dashboard. The two rules must not overlap.
        missing: [{ type: 'query', key: 'preview' }],
        headers: [
          ...baseHeaders,
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
      {
        source: '/:path*',
        has: [{ type: 'query', key: 'preview' }],
        headers: [
          ...baseHeaders,
          { key: 'Content-Security-Policy', value: `frame-ancestors ${previewAncestors}` },
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default nextConfig;
