import type { MetadataRoute } from "next";

import { SITE_URL } from "@/config/site";
import { routing } from "@/i18n/routing";
import { blogHref, getBlogFeed } from "@/lib/blog-api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const languages = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}`]));

  const pricing = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/pricing`]));
  const contact = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/contact`]));
  const privacy = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/privacy`]));
  const terms = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/terms`]));
  const affiliate = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/affiliate`]));
  const affiliateTerms = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/affiliate/terms`]));

  const posts = (await Promise.all(routing.locales.map(async (locale) => (await getBlogFeed(locale)).map((post) => ({ locale, ...post }))))).flat();
  const blog = Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}/blog`]));

  const pages = routing.locales.flatMap((locale) => [
    {
      url: `${SITE_URL}/${locale}`,
      changeFrequency: "weekly" as const,
      priority: locale === routing.defaultLocale ? 1 : 0.8,
      alternates: { languages },
    },
    {
      url: `${SITE_URL}/${locale}/pricing`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      alternates: { languages: pricing },
    },
    {
      url: `${SITE_URL}/${locale}/contact`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
      alternates: { languages: contact },
    },
    {
      url: `${SITE_URL}/${locale}/privacy`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
      alternates: { languages: privacy },
    },
    {
      url: `${SITE_URL}/${locale}/terms`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
      alternates: { languages: terms },
    },
    {
      url: `${SITE_URL}/${locale}/affiliate`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      alternates: { languages: affiliate },
    },
    {
      url: `${SITE_URL}/${locale}/affiliate/terms`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
      alternates: { languages: affiliateTerms },
    },
    {
      url: `${SITE_URL}/${locale}/blog`,
      changeFrequency: "daily" as const,
      priority: 0.7,
      alternates: { languages: blog },
    },
  ]);

  return [
    ...pages,
    ...posts.map((post) => ({
      url: `${SITE_URL}${blogHref(post.locale, post.slug)}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
