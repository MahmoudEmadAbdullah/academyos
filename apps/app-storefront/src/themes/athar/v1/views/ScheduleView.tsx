import Link from 'next/link';
import type { ScheduleViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { DayAgenda, DayPicker } from '@/views/schedule/DayParts';
import { AttendPanel } from '@/views/schedule/AttendParts';

export function ScheduleView(props: ScheduleViewProps) {
  const { m, days } = props;

  return (
    <div className="atr-schedule">
      <header className="atr-me__hero">
        <div className="atr-container">
          <Link href="/account" className="atr-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <div className="atr-schedule__top">
            <div>
              <h1 className="atr-page-title">{m.schedule.title}</h1>
              <p className="atr-page-lead">{m.schedule.lead}</p>
            </div>
            <nav className="atr-schedule__nav" aria-label={m.schedule.title}>
              <Link href={props.prevHref} aria-label={m.schedule.previous} className="atr-schedule__step">
                <Icon name="chevron" size={16} />
              </Link>
              <span>{props.current ? m.schedule.thisWeek : props.range}</span>
              <Link href={props.nextHref} aria-label={m.schedule.next} className="atr-schedule__step atr-schedule__step--next">
                <Icon name="chevron" size={16} />
              </Link>
              {!props.current ? (
                <Link href={props.todayHref} className="atr-btn atr-btn--ghost atr-btn--sm">
                  {m.schedule.today}
                </Link>
              ) : null}
            </nav>
          </div>

          <DayPicker m={m} days={days} />
        </div>
      </header>

      <div className="atr-container atr-schedule__body">
        {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
        <AttendPanel attend={props.attend} buttonClass="atr-btn atr-btn--primary" />

        {props.failed ? null : <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="atr-btn atr-btn--primary atr-btn--sm" />}

        <p className="atr-schedule__note">
          <Icon name="mail" size={15} />
          {m.schedule.reminder}
        </p>
      </div>
    </div>
  );
}

