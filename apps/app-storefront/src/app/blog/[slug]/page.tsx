import { ArticleRoute, articleMetadata, type BlogSearchParams } from '@/views/blog/BlogRoutes';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<BlogSearchParams>;
}

export async function generateMetadata({ params, searchParams }: Props) {
  return articleMetadata(decodeURIComponent((await params).slug), await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <ArticleRoute slug={decodeURIComponent(slug)} params={query} />;
}
