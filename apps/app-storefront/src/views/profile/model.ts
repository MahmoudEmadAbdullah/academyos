import { getI18n } from '@/lib/i18n/current';
import { getStudentProfile } from '@/lib/profile';

export async function loadProfileView(token: string) {
  const [{ m, f }, profile] = await Promise.all([getI18n(), getStudentProfile(token)]);
  if (!profile) return { m, f, profile: null, stats: null };

  const percents = profile.exams.filter((exam) => exam.maxScore > 0).map((exam) => exam.score / exam.maxScore);
  const average = percents.length ? Math.round((percents.reduce((sum, value) => sum + value, 0) / percents.length) * 100) : null;

  return {
    m,
    f,
    profile,
    stats: {
      started: profile.courses.length,
      finished: profile.courses.filter((course) => course.finished).length,
      certificates: profile.certificates.length,
      average,
      accuracy: profile.practice && profile.practice.answered ? Math.round((profile.practice.correct / profile.practice.answered) * 100) : null,
      empty: !profile.courses.length && !profile.certificates.length && !profile.exams.length && !profile.practice,
    },
  };
}

export type ProfileViewProps = Awaited<ReturnType<typeof loadProfileView>>;
