const required = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`متغيّر البيئة ${name} مطلوب`);
  return value;
};

export const env = {
  apiUrl: required('ACADEMYOS_API_URL', process.env.ACADEMYOS_API_URL),
  mainPlatformDomain: process.env.NEXT_PUBLIC_MAIN_PLATFORM_DOMAIN ?? 'academyos.example',
  cdnUrl: process.env.NEXT_PUBLIC_CDN_URL ?? 'http://localhost:4566/my-bucket',
  devPlatformHost: process.env.DEV_PLATFORM_HOST || null,
  allowPlatformOverride:
    process.env.ALLOW_PLATFORM_OVERRIDE === 'true' || process.env.NODE_ENV !== 'production',
  dashboardOrigins: (process.env.DASHBOARD_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  revalidateSeconds: Number(process.env.PAGE_REVALIDATE_SECONDS ?? 60),
} as const;
