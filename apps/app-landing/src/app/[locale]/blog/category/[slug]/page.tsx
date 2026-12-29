import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { BlogIndex, blogListMetadata } from "@/components/sections/blog-pages";
import type { Locale } from "@/i18n/routing";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  return blogListMetadata(locale, { category: decodeURIComponent(slug) });
}

export default async function BlogCategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  setRequestLocale(locale);
  return <BlogIndex locale={locale} filter={{ category: decodeURIComponent(slug) }} page={(await searchParams).page} />;
}
