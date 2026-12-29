import type { CategoryNav } from '@/lib/category-types';
import type { Messages } from '@/lib/i18n';
import type { StoreCourse } from '@/lib/courses';
import { courseHref } from '@/lib/routes';
import type { Block, Section } from '@/types/platform';

export function coursesSection(
  courses: StoreCourse[],
  m: Messages,
  options: { id?: string; title?: string; subtitle?: string | null; nav?: CategoryNav | null } = {},
): Section {
  return {
    id: options.id ?? 'store-courses',
    widget: 'courses',
    visible: true,
    settings: { title: options.title ?? m.course.listTitle, subtitle: options.subtitle ?? undefined, layout: 'grid', columns: 3 },
    blocks: courses.map((course) => toBlock(course, m)),
    resolved: options.nav ? { categoryNav: options.nav } : null,
  };
}

function toBlock(course: StoreCourse, m: Messages): Block {
  return {
    id: course.scid,
    type: 'course',
    settings: {
      title: course.title,
      description: course.description ?? undefined,
      image: course.cover ?? undefined,
      lessons: course.stats.lessons,
      duration: m.common.duration(course.stats.durationSec) ?? undefined,
      price: course.access === 'FREE' ? m.common.free : undefined,
      badge: course.certificate ? m.course.withCertificate : undefined,
      instructor: course.instructors?.[0]?.name,
      instructorPhoto: course.instructors?.[0]?.photo ?? undefined,
      category: course.categories?.[0]?.shortName ?? undefined,
      href: courseHref(course.slug),
      buttonLabel: m.course.start,
    },
  };
}
