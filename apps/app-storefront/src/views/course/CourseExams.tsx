import Link from 'next/link';
import { LocalTime } from '@/app/account/exams/local-time';
import { examHref } from '@/lib/routes';
import type { CourseViewProps } from './model';

export function CourseExams({ exams, m }: Pick<CourseViewProps, 'exams' | 'm'>) {
  if (!exams.length) return null;

  return (
    <section className="sc-course-exams" aria-labelledby="course-exams-title">
      <h2 id="course-exams-title">{m.course.exams}</h2>
      <ul className="sc-olist">
        {exams.map(({ exam, phase }) => (
          <li key={exam._id}>
            <Link href={examHref(exam._id)} className="sc-olist__row sc-exams__row" data-phase={phase}>
              <span className="sc-olist__main">
                <span className="sc-olist__title">{exam.title}</span>
                <span className="sc-olist__sub">
                  {phase === 'UPCOMING' && exam.opensAt ? (
                    <>
                      {m.course.examStarts} <LocalTime iso={exam.opensAt} />
                    </>
                  ) : (
                    <>
                      {m.course.examEnds} <LocalTime iso={exam.attempt?.dueAt ?? exam.closesAt ?? exam.now} />
                    </>
                  )}
                  {exam.durationMin && !exam.attempt ? `${m.common.sep}${m.common.minutes(exam.durationMin)}` : ''}
                </span>
              </span>
              <span className="sc-olist__side">
                <span className="sc-exams__phase" data-phase={phase}>
                  {m.exams.phase[phase]}
                </span>
                {phase !== 'UPCOMING' ? (
                  <span className="sc-olist__cta">{phase === 'TAKING' ? m.course.continueExam : m.course.startExam}</span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
