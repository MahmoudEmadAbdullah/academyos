export default () => ({
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  cdn: process.env.CDN || '',
  mainPlatformDomain: process.env.MAIN_PLATFORM_DOMAIN || 'academyos.example',
  storefrontRevalidateUrl: process.env.STOREFRONT_REVALIDATE_URL || '',
  storefrontRevalidateSecret: process.env.STOREFRONT_REVALIDATE_SECRET || '',
  landingRevalidateUrl: process.env.LANDING_REVALIDATE_URL || '',
  landingRevalidateSecret: process.env.LANDING_REVALIDATE_SECRET || '',
  storefrontOrigin: process.env.STOREFRONT_ORIGIN || 'http://localhost:3100',
  platformUrlTemplate: process.env.PLATFORM_URL_TEMPLATE || '',
  dashboardOrigin: process.env.DASHBOARD_ORIGIN || 'http://localhost:3000',
  mobileReturnSchemes: (process.env.MOBILE_RETURN_SCHEMES || 'academyos')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  publicApiOrigin: process.env.PUBLIC_API_ORIGIN || 'http://localhost:4000',
  paymentCredentialsKey: process.env.PAYMENT_CREDENTIALS_KEY || '',
});
