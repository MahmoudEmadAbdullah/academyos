import type { Metadata } from 'next';
import Link from 'next/link';
import { permanentRedirect } from 'next/navigation';
import { SectionRenderer } from '@/components/SectionRenderer';
import { PlatformShell } from '@/components/PlatformShell';
import { getStoreCategories, getStoreCategory } from '@/lib/categories';
import { categoryNav, type StoreCategory } from '@/lib/category-types';
import { getStoreCourses } from '@/lib/courses';
import { coursesSection } from '@/lib/course-section';
import { getI18n } from '@/lib/i18n/current';
import { languageAlternates } from '@/lib/i18n/metadata';
import { categoryHref, COURSES_SLUG } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { CategoryFilter } from '@/views/catalog/CategoryParts';

type Query = { q?: string | string[]; category?: string | string[] };
type Props = { searchParams: Promise<Query> };

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value.trim() : '');

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [{ m }, query] = await Promise.all([getI18n(), searchParams]);
  const slug = one(query.category);
  const found = slug ? await getStoreCategory(slug).catch(() => null) : null;
  const category = found?.category;
  if (!category) return { title: m.course.listTitle };
  return {
    title: category.name,
    description: category.description ?? undefined,
    alternates: await languageAlternates(categoryHref(category.slug)),
  };
}

export default async function CoursesPage({ searchParams }: Props) {
  const query = await searchParams;
  const slug = one(query.category);
  const search = one(query.q).toLowerCase();

  const [found, tree, student, { m }] = await Promise.all([
    slug ? getStoreCategory(slug).catch(() => ({ category: null, redirect: null })) : null,
    getStoreCategories(),
    readStudent(),
    getI18n(),
  ]);
  if (found?.redirect) permanentRedirect(categoryHref(found.redirect));

  const category: StoreCategory | null = found?.category ?? null;
  const missing = Boolean(slug) && !category;
  const all = missing ? [] : await getStoreCourses(undefined, category?.slug);
  const courses = search ? all.filter((course) => course.title.toLowerCase().includes(search)) : all;
  const nav = tree ? categoryNav(tree.categories, category?.slug ?? null, m.categories) : null;

  return (
    <PlatformShell student={student}>
      {({ layout, platform }) =>
        courses.length === 0 ? (
          <div className="sc-container sc-section sc-courses-empty">
            <h1>{category?.name ?? m.course.listTitle}</h1>
            <CategoryFilter nav={nav} className="sc-cats--center" />
            <p>{missing ? m.categories.notFound : search ? m.course.noResults : category ? m.categories.empty : m.course.empty}</p>
            {missing || category ? (
              <Link href={COURSES_SLUG} className="sc-button">
                {m.categories.browseAll}
              </Link>
            ) : null}
          </div>
        ) : (
          <SectionRenderer
            sections={[
              coursesSection(courses, m, {
                title: category?.name,
                subtitle: category ? (category.description ?? m.categories.courses(courses.length)) : null,
                nav,
              }),
            ]}
            theme={layout}
            platform={platform}
          />
        )
      }
    </PlatformShell>
  );
}
