import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Powered-By", value: "AcademyOS" }] }];
  },
  experimental: {
    // Tag revalidation lives in memory, so a disk cache would serve stale data after a restart.
    isrFlushToDisk: false,
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
