import Link from 'next/link';
import { LocalTime } from '@/app/account/exams/local-time';
import { examHref } from '@/lib/routes';
import type { ExamRow, ExamsViewProps } from '@/views';
import { ExamsSpotlight } from '@/views/exams/SpotlightParts';
import { AcctShell } from './_shell';
import { SlotsPercent } from '../widgets/_art';

export function ExamsView(props: ExamsViewProps) {
  return (
    <AcctShell m={props.m} active="exams">
      <Content {...props} />
    </AcctShell>
  );
}

function Content({ m, f, exams, now, upcoming, past, averagePercent }: ExamsViewProps) {
  return (
    <div className="mtn-exams">
      <header className="mtn-me__hero">
        <div className="mtn-container">
          <Link href="/account" className="mtn-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <h1 className="mtn-page-title">{m.exams.title}</h1>
          <p className="mtn-page-lead">{m.exams.intro}</p>

          {exams.length ? (
            <ul className="mtn-me__stats mtn-exams__stats">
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
                  <b className="mtn-exams__avg">{averagePercent === null ? '—' : m.common.percent(Math.round(averagePercent * 100))}</b>
                  <span>{m.exams.average}</span>
                </span>
              </li>
            </ul>
          ) : null}
        </div>
      </header>

      <div className="mtn-container mtn-orders mtn-exams__body">

        <ExamsSpotlight m={m} upcoming={upcoming} openNow={now.length} buttonClass="mtn-btn mtn-btn--primary mtn-btn--sm" />

        {now.length ? (
          <section aria-labelledby="exams-now">
            <h2 id="exams-now" className="mtn-orders__title">
              {m.exams.now}
            </h2>
            <ul className="mtn-orders__todo">
              {now.map(({ exam, phase }) => (
                <li key={exam._id}>
                  <Link href={examHref(exam._id)} className="mtn-orders__card mtn-exams__card">
                    <span className="mtn-orders__main">
                      <b>{exam.title}</b>
                      <small>
                        {m.exams.ends} <LocalTime iso={exam.attempt?.dueAt ?? exam.closesAt ?? exam.now} />
                        {exam.durationMin && !exam.attempt
                          ? `${m.common.sep}${m.common.minutes(exam.durationMin)}`
                          : ''}
                      </small>
                    </span>
                    <span className="mtn-orders__pay">
                      <span className="sc-exams__phase" data-phase={phase}>
                        {m.exams.phase[phase]}
                      </span>
                      <span className="mtn-btn mtn-btn--primary mtn-btn--sm">{m.exams.action[phase]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}


        {past.length ? (
          <section aria-labelledby="exams-past">
            <h2 id="exams-past" className="mtn-orders__title">
              {m.exams.past}
            </h2>
            <ul className="mtn-exams__results">{past.map((row) => PastCard(row, m, f))}</ul>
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
      <Link href={examHref(exam._id)} className="mtn-exams__result">
        <span className="mtn-exams__result-head">
          <span className="sc-exams__phase" data-phase={phase}>
            {m.exams.phase[phase]}
          </span>
          {exam.closesAt ? (
            <small>
              <LocalTime iso={exam.attempt?.submittedAt ?? exam.closesAt} dateOnly />
            </small>
          ) : null}
        </span>

        <b className="mtn-exams__result-title">{exam.title}</b>

        {exam.result ? (
          <>
            <span className="mtn-exams__score">
              <strong>{f.number(exam.result.score, 2)}</strong>
              <span>{m.exams.outOf(f.number(exam.result.maxScore, 2))}</span>
              {ratio !== null ? <em>{m.common.percent(Math.round(ratio * 100))}</em> : null}
            </span>
            {ratio !== null ? (
              <SlotsPercent percent={Math.max(Math.round(ratio * 100), 3)} />
            ) : null}
          </>
        ) : (
          <span className="mtn-exams__pending">
            {phase === 'MISSED' ? m.exams.missedShort : m.exams.awaitingResult}
          </span>
        )}
      </Link>
    </li>
  );
}
