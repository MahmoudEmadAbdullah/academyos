import Link from 'next/link';
import { LocalTime } from '@/app/account/exams/local-time';
import { examHref } from '@/lib/routes';
import type { ExamsViewProps } from './model';
import { LiveSession } from '../schedule/ScheduleParts';

export function ExamsSpotlight({ m, upcoming, openNow, buttonClass }: { m: ExamsViewProps['m']; upcoming: ExamsViewProps['upcoming']; openNow: number; buttonClass: string }) {
  const t = m.exams.spotlight;
  const [first, ...rest] = upcoming;

  if (!first) {
    return (
      <section className="sc-spot" data-empty aria-labelledby="sc-spot-title">
        <svg className="sc-spot__art" viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="12" y="10" width="40" height="46" rx="6" />
          <path d="M24 10V6h16v4M22 26h20M22 34h20M22 42h12" strokeLinecap="round" />
          <circle cx="46" cy="46" r="9" fill="var(--color-bg, #fff)" />
          <path d="M46 42v4l3 2" strokeLinecap="round" />
        </svg>
        <div>
          <h2 id="sc-spot-title">{t.noneTitle}</h2>
          <p>{openNow ? t.nowHint : t.noneText}</p>
        </div>
      </section>
    );
  }

  const exam = first.exam;
  return (
    <section className="sc-spot" aria-labelledby="sc-spot-title">
      <article className="sc-spot__card">
        <div className="sc-spot__info">
          <span className="sc-spot__label">{exam.kind === 'HOMEWORK' ? t.homework : t.title}</span>
          <h2 id="sc-spot-title">{exam.title}</h2>
          <dl className="sc-spot__facts">
            <div>
              <dt>{t.opens}</dt>
              <dd>{exam.opensAt ? <LocalTime iso={exam.opensAt} /> : m.exams.noDate}</dd>
            </div>
            {exam.durationMin ? (
              <div>
                <dt>{t.duration}</dt>
                <dd>{m.common.minutes(exam.durationMin)}</dd>
              </div>
            ) : null}
          </dl>
          <Link href={examHref(exam._id)} className={buttonClass}>
            {t.details}
          </Link>
        </div>
        {exam.opensAt ? (
          <div className="sc-spot__clock">
            <LiveSession row={{ kind: 'EXAM', startsAt: exam.opensAt, endsAt: exam.closesAt, url: null, meetingProvider: null, serverNow: exam.now }} />
          </div>
        ) : null}
      </article>

      {rest.length ? (
        <div className="sc-spot__more">
          <h3>{t.more}</h3>
          <ol>
            {rest.map(({ exam: row }) => (
              <li key={row._id}>
                <Link href={examHref(row._id)}>
                  <b>{row.title}</b>
                  <small>{row.opensAt ? <LocalTime iso={row.opensAt} /> : m.exams.noDate}</small>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
