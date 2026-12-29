import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { BlogIndex, blogListMetadata } from "@/components/sections/blog-pages";
import type { Locale } from "@/i18n/routing";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ page?: string; q?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return blogListMetadata((await params).locale, {}, (await searchParams).q);
}

export default async function BlogPage({ params, searchParams }: Props) {
  const { locale } = (await params) as { locale: Locale };
  const { page, q } = await searchParams;
  setRequestLocale(locale);
  return <BlogIndex locale={locale} filter={{}} page={page} search={q} />;
}
