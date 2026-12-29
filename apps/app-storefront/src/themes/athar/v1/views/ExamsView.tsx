import Link from 'next/link';
import { LocalTime } from '@/app/account/exams/local-time';
import { examHref } from '@/lib/routes';
import type { ExamRow, ExamsViewProps } from '@/views';
import { ExamsSpotlight } from '@/views/exams/SpotlightParts';

export function ExamsView({ m, f, exams, now, upcoming, past, averagePercent }: ExamsViewProps) {
  return (
    <div className="atr-exams">
      <header className="atr-me__hero">
        <div className="atr-container">
          <Link href="/account" className="atr-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <h1 className="atr-page-title">{m.exams.title}</h1>
          <p className="atr-page-lead">{m.exams.intro}</p>

          {exams.length ? (
            <ul className="atr-me__stats atr-exams__stats">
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
                  <b className="atr-exams__avg">{averagePercent === null ? '—' : m.common.percent(Math.round(averagePercent * 100))}</b>
                  <span>{m.exams.average}</span>
                </span>
              </li>
            </ul>
          ) : null}
        </div>
      </header>

      <div className="atr-container atr-orders atr-exams__body">

        <ExamsSpotlight m={m} upcoming={upcoming} openNow={now.length} buttonClass="atr-btn atr-btn--primary atr-btn--sm" />

        {now.length ? (
          <section aria-labelledby="exams-now">
            <h2 id="exams-now" className="atr-orders__title">
              {m.exams.now}
            </h2>
            <ul className="atr-orders__todo">
              {now.map(({ exam, phase }) => (
                <li key={exam._id}>
                  <Link href={examHref(exam._id)} className="atr-orders__card atr-exams__card">
                    <span className="atr-orders__main">
                      <b>{exam.title}</b>
                      <small>
                        {m.exams.ends} <LocalTime iso={exam.attempt?.dueAt ?? exam.closesAt ?? exam.now} />
                        {exam.durationMin && !exam.attempt
                          ? `${m.common.sep}${m.common.minutes(exam.durationMin)}`
                          : ''}
                      </small>
                    </span>
                    <span className="atr-orders__pay">
                      <span className="sc-exams__phase" data-phase={phase}>
                        {m.exams.phase[phase]}
                      </span>
                      <span className="atr-btn atr-btn--primary atr-btn--sm">{m.exams.action[phase]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}


        {past.length ? (
          <section aria-labelledby="exams-past">
            <h2 id="exams-past" className="atr-orders__title">
              {m.exams.past}
            </h2>
            <ul className="atr-exams__results">{past.map((row) => PastCard(row, m, f))}</ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function PastCard({ exam, phase }: ExamRow, m: ExamsViewProps['m'], f: ExamsViewProps['f']) {
  const ratio = exam.result && exam.result.maxScore ? exam.result.score / exam.result.maxScore : null;

  return (
    <li key={exam._id}>
      <Link href={examHref(exam._id)} className="atr-exams__result">
        <span className="atr-exams__result-head">
          <span className="sc-exams__phase" data-phase={phase}>
            {m.exams.phase[phase]}
          </span>
          {exam.closesAt ? (
            <small>
              <LocalTime iso={exam.attempt?.submittedAt ?? exam.closesAt} dateOnly />
            </small>
          ) : null}
        </span>

        <b className="atr-exams__result-title">{exam.title}</b>

        {exam.result ? (
          <>
            <span className="atr-exams__score">
              <strong>{f.number(exam.result.score, 2)}</strong>
              <span>{m.exams.outOf(f.number(exam.result.maxScore, 2))}</span>
              {ratio !== null ? <em>{m.common.percent(Math.round(ratio * 100))}</em> : null}
            </span>
            {ratio !== null ? (
              <span className="atr-playlist__bar" aria-hidden="true">
                <i style={{ inlineSize: `${Math.max(Math.round(ratio * 100), 3)}%` }} />
              </span>
            ) : null}
          </>
        ) : (
          <span className="atr-exams__pending">
            {phase === 'MISSED' ? m.exams.missedShort : m.exams.awaitingResult}
          </span>
        )}
      </Link>
    </li>
  );
}
