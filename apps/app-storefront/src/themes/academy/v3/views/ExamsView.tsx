import Link from 'next/link';
import { LocalTime } from '@/app/account/exams/local-time';
import { examHref } from '@/lib/routes';
import type { ExamRow, ExamsViewProps } from '@/views';
import { ExamsSpotlight } from '@/views/exams/SpotlightParts';
import { AccountHead, AccountShell } from './_account';

export function ExamsView({ m, f, exams, now, upcoming, past, averagePercent }: ExamsViewProps) {
  return (
    <AccountShell m={m} active="exams">
      <AccountHead title={m.exams.title} lead={m.exams.intro} />

      {exams.length ? (
        <ul className="acd-kpis">
          <li>
            <span>
              <b>{f.number(now.length)}</b>
              <span>{m.exams.now}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{f.number(upcoming.length)}</b>
              <span>{m.exams.upcoming}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{f.number(past.length)}</b>
              <span>{m.exams.past}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{averagePercent === null ? '—' : m.common.percent(Math.round(averagePercent * 100))}</b>
              <span>{m.exams.average}</span>
            </span>
          </li>
        </ul>
      ) : null}

      <ExamsSpotlight m={m} upcoming={upcoming} openNow={now.length} buttonClass="acd-btn acd-btn--primary acd-btn--sm" />

      {now.length ? (
        <section className="acd-acct__section" aria-labelledby="exams-now">
          <h2 id="exams-now" className="acd-acct__label">
            {m.exams.now}
          </h2>
          <ul className="acd-todo">
            {now.map(({ exam, phase }) => (
              <li key={exam._id}>
                <Link href={examHref(exam._id)} className="acd-todo__card">
                  <span className="acd-todo__main">
                    <span className="sc-exams__phase" data-phase={phase}>
                      {m.exams.phase[phase]}
                    </span>
                    <b>{exam.title}</b>
                    <small>
                      {m.exams.ends} <LocalTime iso={exam.attempt?.dueAt ?? exam.closesAt ?? exam.now} />
                      {exam.durationMin && !exam.attempt ? `${m.common.sep}${m.common.minutes(exam.durationMin)}` : ''}
                    </small>
                  </span>
                  <span className="acd-todo__side">
                    <span className="acd-btn acd-btn--primary acd-btn--sm">{m.exams.action[phase]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}


      {past.length ? (
        <section className="acd-acct__section" aria-labelledby="exams-past">
          <h2 id="exams-past" className="acd-acct__label">
            {m.exams.past}
          </h2>
          <ul className="acd-results">{past.map((row) => PastCard(row, m, f))}</ul>
        </section>
      ) : null}
    </AccountShell>
  );
}

function PastCard({ exam, phase }: ExamRow, m: ExamsViewProps['m'], f: ExamsViewProps['f']) {
  const ratio = exam.result && exam.result.maxScore ? exam.result.score / exam.result.maxScore : null;

  return (
    <li key={exam._id}>
      <Link href={examHref(exam._id)} className="acd-result">
        <span className="acd-result__head">
          <span className="sc-exams__phase" data-phase={phase}>
            {m.exams.phase[phase]}
          </span>
          {exam.closesAt ? (
            <small>
              <LocalTime iso={exam.attempt?.submittedAt ?? exam.closesAt} dateOnly />
            </small>
          ) : null}
        </span>
        <b className="acd-result__title">{exam.title}</b>
        {exam.result ? (
          <>
            <span className="acd-result__score">
              <strong>{f.number(exam.result.score, 2)}</strong>
              <span>{m.exams.outOf(f.number(exam.result.maxScore, 2))}</span>
              {ratio !== null ? <em>{m.common.percent(Math.round(ratio * 100))}</em> : null}
            </span>
            {ratio !== null ? (
              <span className="acd-bar" aria-hidden="true">
                <i style={{ inlineSize: `${Math.max(Math.round(ratio * 100), 3)}%` }} />
              </span>
            ) : null}
          </>
        ) : (
          <span className="acd-note">{phase === 'MISSED' ? m.exams.missedShort : m.exams.awaitingResult}</span>
        )}
      </Link>
    </li>
  );
}
