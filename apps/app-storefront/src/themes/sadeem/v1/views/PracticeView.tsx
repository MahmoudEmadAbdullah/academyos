import { Constellation } from '../widgets/_art';
import Link from 'next/link';
import { startPracticeAction } from '@/app/account/practice/actions';
import { PracticeRunner } from '@/app/account/practice/practice-runner';
import type { PracticeViewProps } from '@/views';

export function PracticeView({ m, f, dayLetter, practice, state, error, streakLine, accuracy }: PracticeViewProps) {
  if (state !== 'ready' || !practice) {
    return (
      <div className="sdm-container sdm-orders">
        <header className="sdm-orders__head">
          <div>
            <Link href="/account" className="sdm-orders__back">
              <span aria-hidden="true">→</span> {m.practice.back}
            </Link>
            <h1>{m.practice.title}</h1>
          </div>
        </header>
        {state === 'error' ? (
          <p className="sdm-me__empty" role="alert">
            {m.practice.loadFailed}
          </p>
        ) : (
          <div className="sdm-me__empty">
            <p>{m.practice.noneLong}</p>
            <Link className="sdm-btn sdm-btn--primary" href="/courses">
              {m.practice.browse}
            </Link>
          </div>
        )}
      </div>
    );
  }

  const lit = practice.streak.current > 0;

  return (
    <div className="sdm-practice">
      <header className="sdm-practice__hero">
        <div className="sdm-container">
          <Link href="/account" className="sdm-orders__back">
            <span aria-hidden="true">→</span> {m.practice.back}
          </Link>

          <div className="sdm-practice__top">
            <div>
              <p className="sdm-me__hello">{m.practice.title}</p>
              <h1 className="sdm-practice__streak" data-lit={lit}>
                <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor" aria-hidden="true">
                  <path d="M12 10.941c2.333-3.308.167-7.823-1-8.941 0 3.395-2.235 5.299-3.667 6.706C5.903 10.114 5 12.327 5 14.294 5 17.998 8.134 21 12 21s7-3.002 7-6.706c0-1.712-1.232-4.403-2.333-5.588-2.084 3.353-3.257 3.353-4.667 2.235z" />
                </svg>
                {lit ? <b>{f.number(practice.streak.current)}</b> : <span>{m.practice.startStreak}</span>}
              </h1>
              <p className="sdm-practice__line">{streakLine}</p>
            </div>

            <Constellation total={practice.week.length} done={practice.week.filter((item) => item.done).length} height={70} />
            <ol className="sdm-practice__week" aria-label={m.practice.lastWeek}>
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

          <dl className="sdm-me__stats sdm-practice__stats">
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

      <div className="sdm-container sdm-practice__body">
        {error ? (
          <p className="sc-auth__error" role="alert">
            {error}
          </p>
        ) : null}

        <section className="sdm-practice__session">
          {practice.today ? (
            <PracticeRunner initial={practice.today} streak={practice.streak} />
          ) : (
            <form action={startPracticeAction} className="sdm-final sdm-practice__start">
              <span className="sdm-tag sdm-tag--gold">{m.practice.ready}</span>
              <h2 className="sdm-final__title">{m.practice.waiting}</h2>
              <p className="sdm-final__text">
                {practice.totals.due > 0
                  ? m.practice.due(practice.totals.due)
                  : m.practice.pitch}
              </p>
              <button type="submit" className="sdm-btn sdm-btn--primary">
                {m.practice.start}
              </button>
            </form>
          )}
        </section>

        <section aria-labelledby="topics-title">
          <header className="sdm-me__head">
            <h2 id="topics-title">{m.practice.topics}</h2>
          </header>
          {practice.topics.length ? (
            <ul className="sdm-practice__topics">
              {practice.topics.map((topic) => (
                <li key={topic.tag} data-level={topic.percent >= 70 ? 'good' : topic.percent >= 40 ? 'mid' : 'low'}>
                  <p>
                    <span dir="auto">{topic.tag}</span>
                    <b>{m.common.percent(topic.percent)}</b>
                  </p>
                  <span className="sdm-playlist__bar" aria-hidden="true">
                    <i style={{ inlineSize: `${Math.max(topic.percent, 4)}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sdm-me__muted">{m.practice.topicsHint}</p>
          )}
        </section>
      </div>
    </div>
  );
}
