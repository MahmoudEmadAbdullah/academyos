import Link from 'next/link';
import { startPracticeAction } from '@/app/account/practice/actions';
import { PracticeRunner } from '@/app/account/practice/practice-runner';
import type { PracticeViewProps } from '@/views';
import { AcctShell } from './_shell';
import { Groove } from '../widgets/_art';

export function PracticeView(props: PracticeViewProps) {
  return (
    <AcctShell m={props.m} active="practice" practice>
      <Content {...props} />
    </AcctShell>
  );
}

function Content({ m, f, dayLetter, practice, state, error, streakLine, accuracy }: PracticeViewProps) {
  if (state !== 'ready' || !practice) {
    return (
      <div className="nqs-container nqs-orders">
        <header className="nqs-orders__head">
          <div>
            <Link href="/account" className="nqs-orders__back">
              <span aria-hidden="true">→</span> {m.practice.back}
            </Link>
            <h1>{m.practice.title}</h1>
          </div>
        </header>
        {state === 'error' ? (
          <p className="nqs-me__empty" role="alert">
            {m.practice.loadFailed}
          </p>
        ) : (
          <div className="nqs-me__empty">
            <p>{m.practice.noneLong}</p>
            <Link className="nqs-btn nqs-btn--primary" href="/courses">
              {m.practice.browse}
            </Link>
          </div>
        )}
      </div>
    );
  }

  const lit = practice.streak.current > 0;

  return (
    <div className="nqs-practice">
      <header className="nqs-practice__hero">
        <div className="nqs-container">
          <Link href="/account" className="nqs-orders__back">
            <span aria-hidden="true">→</span> {m.practice.back}
          </Link>

          <div className="nqs-practice__top">
            <div>
              <p className="nqs-me__hello">{m.practice.title}</p>
              <h1 className="nqs-practice__streak" data-lit={lit}>
                <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor" aria-hidden="true">
                  <path d="M12 10.941c2.333-3.308.167-7.823-1-8.941 0 3.395-2.235 5.299-3.667 6.706C5.903 10.114 5 12.327 5 14.294 5 17.998 8.134 21 12 21s7-3.002 7-6.706c0-1.712-1.232-4.403-2.333-5.588-2.084 3.353-3.257 3.353-4.667 2.235z" />
                </svg>
                {lit ? <b>{f.number(practice.streak.current)}</b> : <span>{m.practice.startStreak}</span>}
              </h1>
              <p className="nqs-practice__line">{streakLine}</p>
            </div>
            <ol className="nqs-practice__week" aria-label={m.practice.lastWeek}>
              {practice.week.map((item) => (
                <li key={item.day} data-done={item.done} data-today={item.day === practice.day}>
                  <i aria-hidden="true" />
                  <span aria-hidden="true">{dayLetter(item.day)}</span>
                  <span className="sc-visually-hidden">
                    {item.day} — {item.done ? m.practice.dayDone : m.practice.dayMissed}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <dl className="nqs-me__stats nqs-practice__stats">
            <div>
              <dd>{f.number(practice.totals.answered)}</dd>
              <dt>{m.practice.answers}</dt>
            </div>
            <div>
              <dd>{accuracy}</dd>
              <dt>{m.practice.accuracy}</dt>
            </div>
            <div>
              <dd>
                {f.number(practice.totals.mastered)}
                <small> / {f.number(practice.totals.questions)}</small>
              </dd>
              <dt>{m.practice.mastered}</dt>
            </div>
          </dl>
        </div>
      </header>

      <div className="nqs-container nqs-practice__body">
        {error ? (
          <p className="sc-auth__error" role="alert">
            {error}
          </p>
        ) : null}

        <section className="nqs-practice__session">
          {practice.today ? (
            <PracticeRunner initial={practice.today} streak={practice.streak} />
          ) : (
            <form action={startPracticeAction} className="nqs-final nqs-practice__start">
              <span className="nqs-tag nqs-tag--gold">{m.practice.ready}</span>
              <h2 className="nqs-final__title">{m.practice.waiting}</h2>
              <p className="nqs-final__text">
                {practice.totals.due > 0
                  ? m.practice.due(practice.totals.due)
                  : m.practice.pitch}
              </p>
              <button type="submit" className="nqs-btn nqs-btn--primary">
                {m.practice.start}
              </button>
            </form>
          )}
        </section>

        <section aria-labelledby="topics-title">
          <header className="nqs-me__head">
            <h2 id="topics-title">{m.practice.topics}</h2>
          </header>
          {practice.topics.length ? (
            <ul className="nqs-practice__topics">
              {practice.topics.map((topic) => (
                <li key={topic.tag} data-level={topic.percent >= 70 ? 'good' : topic.percent >= 40 ? 'mid' : 'low'}>
                  <p>
                    <span dir="auto">{topic.tag}</span>
                    <b>{m.common.percent(topic.percent)}</b>
                  </p>
                  <Groove percent={Math.max(topic.percent, 4)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="nqs-me__muted">{m.practice.topicsHint}</p>
          )}
        </section>
      </div>
    </div>
  );
}
