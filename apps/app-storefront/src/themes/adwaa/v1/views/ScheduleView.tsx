import Link from 'next/link';
import type { ScheduleViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { DayAgenda, DayPicker } from '@/views/schedule/DayParts';
import { AttendPanel } from '@/views/schedule/AttendParts';

export function ScheduleView(props: ScheduleViewProps) {
  const { m, days } = props;

  return (
    <div className="adw-schedule">
      <header className="adw-me__hero">
        <div className="adw-container">
          <Link href="/account" className="adw-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <div className="adw-schedule__top">
            <div>
              <h1 className="adw-page-title">{m.schedule.title}</h1>
              <p className="adw-page-lead">{m.schedule.lead}</p>
            </div>
            <nav className="adw-schedule__nav" aria-label={m.schedule.title}>
              <Link href={props.prevHref} aria-label={m.schedule.previous} className="adw-schedule__step">
                <Icon name="chevron" size={16} />
              </Link>
              <span>{props.current ? m.schedule.thisWeek : props.range}</span>
              <Link href={props.nextHref} aria-label={m.schedule.next} className="adw-schedule__step adw-schedule__step--next">
                <Icon name="chevron" size={16} />
              </Link>
              {!props.current ? (
                <Link href={props.todayHref} className="adw-btn adw-btn--ghost adw-btn--sm">
                  {m.schedule.today}
                </Link>
              ) : null}
            </nav>
          </div>

          <DayPicker m={m} days={days} />
        </div>
      </header>

      <div className="adw-container adw-schedule__body">
        {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
        <AttendPanel attend={props.attend} buttonClass="adw-btn adw-btn--primary" />

        {props.failed ? null : <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="adw-btn adw-btn--primary adw-btn--sm" />}

        <p className="adw-schedule__note">
          <Icon name="mail" size={15} />
          {m.schedule.reminder}
        </p>
      </div>
    </div>
  );
}

