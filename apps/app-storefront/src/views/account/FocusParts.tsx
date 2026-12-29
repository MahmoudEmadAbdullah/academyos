import Link from 'next/link';
import type { Messages } from '@/lib/i18n';
import type { AccountFocus as Focus } from './model';
import { SessionJoin } from '../schedule/ScheduleParts';
import { StudentPass } from './CardParts';

export function AccountFocus({ m, focus, buttonClass }: { m: Messages; focus: Focus; buttonClass: string }) {
  const next = focus.next;
  const t = m.account.focus;

  return (
    <section className="sc-focus" aria-label={t.next}>
      <article className="sc-focus__next" data-live={next?.live || undefined} data-empty={next ? undefined : true}>
        <span className="sc-focus__label">
          {next?.live ? <i className="sc-dayplan__pulse" aria-hidden="true" /> : null}
          {next?.live ? t.now : t.next}
        </span>
        {next ? (
          <>
            <span className="sc-focus__kind">{m.schedule.kind[next.kind]}</span>
            <h2>{next.title}</h2>
            <p className="sc-focus__when">{next.when}</p>
            <ul className="sc-focus__meta">
              {next.courseTitle ? <li>{next.courseTitle}</li> : null}
              {next.kind === 'SESSION' ? <li>{next.mode === 'IN_PERSON' ? (next.place ?? m.schedule.inPerson) : m.schedule.online}</li> : null}
            </ul>
            <div className="sc-focus__actions">
              <SessionJoin row={next} className={buttonClass} />
              <Link href={next.href} className="sc-focus__link">
                {t.openSchedule}
              </Link>
            </div>
            {next.todayCount > 1 ? <small className="sc-focus__today">{t.todayCount(next.todayCount)}</small> : null}
          </>
        ) : (
          <>
            <p className="sc-focus__empty">{t.noNext}</p>
            <div className="sc-focus__actions">
              <Link href="/account/schedule" className="sc-focus__link">
                {t.openSchedule}
              </Link>
            </div>
          </>
        )}
      </article>

      <div className="sc-focus__todo">
        <h2>{t.todo}</h2>
        {focus.tasks.length ? (
          <ul>
            {focus.tasks.map((task) => (
              <li key={task.key}>
                <Link href={task.href} className="sc-focus__task" data-tone={task.tone} data-kind={task.key}>
                  <span>
                    <b>{task.title}</b>
                    <small>{task.hint}</small>
                  </span>
                  <i aria-hidden="true">←</i>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sc-focus__clear">{t.allClear}</p>
        )}
        {focus.card ? <StudentPass card={focus.card} /> : null}
      </div>

      {focus.subscriptions.length ? <MySubscriptions m={m} rows={focus.subscriptions} /> : null}
    </section>
  );
}

function MySubscriptions({ m, rows }: { m: Messages; rows: Focus['subscriptions'] }) {
  const t = m.account.subs;
  return (
    <section className="sc-subs" id="subscriptions" aria-label={t.title}>
      <h2>{t.title}</h2>
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="sc-subs__row" data-state={row.state}>
            <span className="sc-subs__main">
              <b>{row.title}</b>
              <small>{row.access}</small>
            </span>
            {row.due ? <span className="sc-subs__due">{row.due}</span> : null}
            <span className="sc-subs__state">{row.stateLabel}</span>
            {row.renewHref ? (
              <Link href={row.renewHref} className="sc-subs__renew">
                {t.renew}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      {rows.some((row) => row.due) ? <p className="sc-subs__note">{t.payAtCenter}</p> : null}
    </section>
  );
}
