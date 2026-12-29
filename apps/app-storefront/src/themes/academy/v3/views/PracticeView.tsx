import Link from 'next/link';
import { startPracticeAction } from '@/app/account/practice/actions';
import { PracticeRunner } from '@/app/account/practice/practice-runner';
import type { PracticeViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { cx } from '../widgets/_shared';
import { AccountHead, AccountShell } from './_account';

export function PracticeView({ m, f, dayLetter, practice, state, error, streakLine, accuracy }: PracticeViewProps) {
  if (state !== 'ready' || !practice) {
    return (
      <AccountShell m={m} active="practice">
        <AccountHead title={m.practice.title} />
        {state === 'error' ? (
          <p className="acd-empty" role="alert">
            {m.practice.loadFailed}
          </p>
        ) : (
          <div className="acd-empty">
            <Icon name="target" size={30} />
            <p>{m.practice.noneLong}</p>
            <Link className="acd-btn acd-btn--primary" href="/courses">
              {m.practice.browse}
            </Link>
          </div>
        )}
      </AccountShell>
    );
  }

  const lit = practice.streak.current > 0;

  return (
    <AccountShell m={m} active="practice">
      <AccountHead title={m.practice.title} lead={streakLine} />

      <section className="acd-streak">
        <div className="acd-streak__count" data-lit={lit}>
          <Icon name="flame" size={34} />
          {lit ? <b>{f.number(practice.streak.current)}</b> : <span>{m.practice.startStreak}</span>}
        </div>
        <ol className="acd-week" aria-label={m.practice.lastWeek}>
          {practice.week.map((item) => (
            <li key={item.day} className={cx(item.done && 'is-done', item.day === practice.day && 'is-today')}>
              <span aria-hidden="true">{dayLetter(item.day)}</span>
              <span className="sc-visually-hidden">
                {item.day} — {item.done ? m.practice.dayDone : m.practice.dayMissed}
              </span>
            </li>
          ))}
        </ol>
        <dl className="acd-streak__stats">
          <div>
            <dd>{practice.totals.answered ? f.number(practice.totals.answered) : '—'}</dd>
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
      </section>

      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="acd-practice">
        {practice.today ? (
          <PracticeRunner initial={practice.today} streak={practice.streak} />
        ) : (
          <form action={startPracticeAction} className="acd-practice__start">
            <span className="acd-chip acd-chip--primary">{m.practice.ready}</span>
            <h2>{m.practice.waiting}</h2>
            <p>{practice.totals.due > 0 ? m.practice.due(practice.totals.due) : m.practice.pitch}</p>
            <button type="submit" className="acd-btn acd-btn--primary">
              {m.practice.start}
            </button>
          </form>
        )}
      </section>

      <section className="acd-acct__section" aria-labelledby="topics-title">
        <h2 id="topics-title" className="acd-acct__label">
          {m.practice.topics}
        </h2>
        {practice.topics.length ? (
          <ul className="acd-topics">
            {practice.topics.map((topic) => (
              <li key={topic.tag} data-level={topic.percent >= 70 ? 'good' : topic.percent >= 40 ? 'mid' : 'low'}>
                <p>
                  <span dir="auto">{topic.tag}</span>
                  <b>{m.common.percent(topic.percent)}</b>
                </p>
                <span className="acd-bar" aria-hidden="true">
                  <i style={{ inlineSize: `${Math.max(topic.percent, 4)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="acd-note">{m.practice.topicsHint}</p>
        )}
      </section>
    </AccountShell>
  );
}
