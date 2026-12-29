import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  transpilePackages: ["@academyos/frontend-shared", "@academyos/preview-bridge"],
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
