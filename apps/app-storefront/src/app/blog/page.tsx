import { BlogFeedRoute, blogFeedMetadata, type BlogSearchParams } from '@/views/blog/BlogRoutes';
import { BLOG_SLUG } from '@/lib/blog';

interface Props {
  searchParams: Promise<BlogSearchParams>;
}

export const generateMetadata = async ({ searchParams }: Props) => blogFeedMetadata({}, BLOG_SLUG, await searchParams);

export default async function Page({ searchParams }: Props) {
  return <BlogFeedRoute filter={{}} params={await searchParams} />;
}
