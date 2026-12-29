import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { BlogArticle, articleMetadata } from "@/components/sections/blog-pages";
import type { Locale } from "@/i18n/routing";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  return articleMetadata(locale, decodeURIComponent(slug));
}

export default async function BlogArticlePage({ params }: Props) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  setRequestLocale(locale);
  return <BlogArticle locale={locale} slug={decodeURIComponent(slug)} />;
}
