import { courseCrumbs } from '@/lib/category-types';
import { notFound } from 'next/navigation';
import { buildOutline } from '@/app/courses/course-outline';
import { getMyCertificates } from '@/lib/certificates';
import { getStoreOffers } from '@/lib/commerce';
import { getCourseAccess, getCourseProgress, getStoreCourse } from '@/lib/courses';
import { getI18n } from '@/lib/i18n/current';
import { examPhase, getMyExams } from '@/lib/exams';
import { hasStudentCookie, readStudent } from '@/lib/student-session';
import { onSale } from '@/lib/live-price';
import { getCourseReviews, getMyCourseReview } from '@/lib/reviews';
import { getCourseSchedule } from '@/lib/instructors';

export async function loadCourseView(slug: string, query: { e?: string; joined?: string; review?: string; re?: string }) {
  const session = await hasStudentCookie();
  const [student, data, { m, f, locale }, paidAccess, offers, progress, myExams, reviews, myReview, schedule] = await Promise.all([
    readStudent(),
    getStoreCourse(slug),
    getI18n(),
    getCourseAccess(slug, session),
    getStoreOffers(slug),
    getCourseProgress(slug, session),
    session ? getMyExams(slug) : Promise.resolve([]),
    getCourseReviews(slug),
    getMyCourseReview(slug, session),
    getCourseSchedule(slug),
  ]);
  if (!data) notFound();

  const paid = data.course.access === 'PAID';
  const [access, store] = paid ? [paidAccess, offers] : [null, null];
  const selling = Boolean(store?.offers.length && store.methods.length);

  const { course, sections, lessons } = data;
  const { tree, flat } = buildOutline(sections, lessons);

  const exams = student
    ? myExams
        .map((exam) => ({ exam, phase: examPhase(exam) }))
        .filter((row) => ['OPEN', 'TAKING', 'UPCOMING'].includes(row.phase))
        .sort(
          (a, b) =>
            Number(a.phase === 'UPCOMING') - Number(b.phase === 'UPCOMING') ||
            new Date(a.exam.opensAt ?? 0).getTime() - new Date(b.exam.opensAt ?? 0).getTime(),
        )
    : [];

  const doneIds = new Set((progress?.lessons ?? []).filter((row) => row.completedAt).map((row) => row.lesson));

  const resume = flat.find((lesson) => !doneIds.has(lesson._id)) ?? flat[0];
  const locked = paid && !access?.allowed;
  const cheapest = selling && store ? store.offers.reduce((min, offer) => (offer.priceMinor < min.priceMinor ? offer : min)) : null;
  const fromPrice = cheapest && store ? f.money(cheapest.priceMinor, store.currency) : null;
  const fromSale =
    cheapest && store && onSale(cheapest)
      ? {
          was: f.money(cheapest.listPriceMinor, store.currency),
          endsAt: cheapest.saleEndsAt!,
        }
      : null;

  const earnedCertificate = Boolean(student) && course.certificate && Boolean(progress?.completion.finished);
  const previous = earnedCertificate ? await getMyCertificates() : [];

  return {
    m,
    f,
    course,
    here: `/courses/${slug}`,
    signedIn: Boolean(student),
    paid,
    locked,
    access,
    store: locked && selling ? store : null,
    fromPrice,
    outline: tree,
    lessonsCount: lessons.length,
    duration: m.common.duration(course.stats.durationSec),
    resume,
    preview: locked ? flat.find((lesson) => lesson.preview) : undefined,
    doneIds,
    started: doneIds.size > 0,
    progress,
    percent: progress ? Math.round(progress.completion.ratio * 100) : 0,
    exams,
    certificate: earnedCertificate
      ? {
          issuedCode: progress?.certificateCode ?? null,
          defaultNameAr: previous[0]?.studentNameAr ?? student?.fullname ?? '',
        }
      : null,
    joinError: query.e,
    joinedGroup: query.joined,
    fromSale,
    crumbs: courseCrumbs(course.categories),
    instructors: course.instructors ?? [],
    schedule,
    locale,
    reviews,
    myReview,
    reviewNotice: query.review === 'sent' || query.review === 'deleted' ? query.review : null,
    reviewError: query.re ?? null,
  };
}

export type CourseViewProps = Awaited<ReturnType<typeof loadCourseView>>;
