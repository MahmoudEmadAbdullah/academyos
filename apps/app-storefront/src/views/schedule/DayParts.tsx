import Link from 'next/link';
import type { Messages } from '@/lib/i18n';
import type { ScheduleDay, ScheduleViewProps } from './model';
import { LiveSession, SessionJoin } from './ScheduleParts';

export function DayPicker({ m, days }: { m: Messages; days: ScheduleViewProps['days'] }) {
  return (
    <nav className="sc-days" aria-label={m.schedule.day.pick}>
      <ol>
        {days.map((day) => (
          <li key={day.key}>
            <Link
              href={day.href}
              scroll={false}
              className="sc-days__day"
              aria-current={day.selected ? 'date' : undefined}
              data-today={day.today || undefined}
              data-past={day.past || undefined}
              data-busy={day.count > 0 || undefined}
              title={`${day.label} — ${m.schedule.day.count(day.count)}`}
            >
              <small>{day.short}</small>
              <b>{day.day}</b>
              <i className="sc-days__dots" aria-hidden="true">
                {Array.from({ length: Math.min(day.count, 3) }, (_, index) => (
                  <span key={index} />
                ))}
              </i>
              {day.today ? <em className="sc-days__today">{m.schedule.today}</em> : null}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function DayAgenda({
  m,
  day,
  upcoming,
  buttonClass,
}: {
  m: Messages;
  day: ScheduleDay;
  upcoming: ScheduleViewProps['upcoming'];
  buttonClass: string;
}) {
  return (
    <section className="sc-dayplan" aria-labelledby="sc-dayplan-title" data-today={day.today || undefined}>
      <header className="sc-dayplan__head">
        <div>
          {day.today ? <small>{m.schedule.today}</small> : null}
          <h2 id="sc-dayplan-title">{day.label}</h2>
          <span>{day.date}</span>
        </div>
        <span className="sc-dayplan__count">{m.schedule.day.count(day.count)}</span>
      </header>

      {day.items.length ? (
        <ol className="sc-dayplan__list">
          {day.items.map((row) => (
            <li
              key={`${row.kind}-${row.id}`}
              className="sc-dayplan__item"
              data-kind={row.kind}
              data-live={row.live || undefined}
              data-next={(row.next && !row.live) || undefined}
              data-done={(row.done && !row.live) || undefined}
              data-cancelled={row.cancelled || undefined}
            >
              <time className="sc-dayplan__time" dateTime={row.startsAt}>
                <b>{row.start}</b>
                {row.end ? <small>{row.end}</small> : null}
              </time>
              <span className="sc-dayplan__rail" aria-hidden="true" />
              <article className="sc-dayplan__card">
                <div className="sc-dayplan__tags">
                  <span className="sc-dayplan__tag" data-tone={row.live ? 'live' : row.next ? 'next' : undefined}>
                    {row.live ? <i className="sc-dayplan__pulse" aria-hidden="true" /> : null}
                    {row.live ? m.schedule.now : row.next ? m.schedule.day.next : m.schedule.kind[row.kind]}
                  </span>
                  {row.live || row.next ? <span className="sc-dayplan__tag sc-dayplan__tag--soft">{m.schedule.kind[row.kind]}</span> : null}
                  {row.cancelled ? <span className="sc-dayplan__tag" data-tone="off">{m.schedule.day.cancelled}</span> : null}
                  {row.done && !row.cancelled && !row.live ? <span className="sc-dayplan__tag sc-dayplan__tag--soft">{m.schedule.day.done}</span> : null}
                  {row.attendance ? (
                    <span className="sc-dayplan__tag" data-tone={row.attendance}>
                      {m.schedule.attend.status[row.attendance.toUpperCase() as 'PRESENT']}
                    </span>
                  ) : null}
                </div>
                <h3>{row.title}</h3>
                <ul className="sc-dayplan__meta">
                  {row.courseTitle ? <li>{row.courseTitle}</li> : null}
                  {row.instructorName ? <li>{row.instructorName}</li> : null}
                  {row.kind === 'SESSION' ? (
                    <li>{row.mode === 'IN_PERSON' ? (row.place ?? m.schedule.inPerson) : m.schedule.online}</li>
                  ) : null}
                </ul>
                {row.notes ? <p className="sc-dayplan__notes">{row.notes}</p> : null}
                {(row.next || row.live) && !row.cancelled ? <LiveSession row={row} /> : null}
                <div className="sc-dayplan__actions">
                  <SessionJoin row={row} className={buttonClass} />
                  {row.examHref && !row.done ? (
                    <Link href={row.examHref} className={buttonClass}>
                      {m.schedule.openExam}
                    </Link>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <div className="sc-dayplan__empty">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" strokeLinecap="round" />
          </svg>
          <p>{day.today ? m.schedule.day.emptyToday : m.schedule.day.empty}</p>
          {upcoming ? (
            <Link href={upcoming.href} scroll={false} className="sc-dayplan__upcoming">
              {m.schedule.day.upcoming(upcoming.label, upcoming.start)}
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}
