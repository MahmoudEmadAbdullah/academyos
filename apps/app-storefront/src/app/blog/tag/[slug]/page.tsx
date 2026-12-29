import { BlogFeedRoute, blogFeedMetadata, type BlogSearchParams } from '@/views/blog/BlogRoutes';
import { blogTagHref } from '@/lib/blog';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<BlogSearchParams>;
}

const slugOf = (value: string) => decodeURIComponent(value);

export async function generateMetadata({ params, searchParams }: Props) {
  const slug = slugOf((await params).slug);
  return blogFeedMetadata({ tag: slug }, blogTagHref(slug), await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <BlogFeedRoute filter={{ tag: slugOf(slug) }} params={query} />;
}
