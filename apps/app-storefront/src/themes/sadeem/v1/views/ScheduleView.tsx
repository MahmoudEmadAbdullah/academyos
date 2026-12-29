import Link from 'next/link';
import type { ScheduleViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { DayAgenda, DayPicker } from '@/views/schedule/DayParts';
import { AttendPanel } from '@/views/schedule/AttendParts';

export function ScheduleView(props: ScheduleViewProps) {
  const { m, days } = props;

  return (
    <div className="sdm-schedule">
      <header className="sdm-me__hero">
        <div className="sdm-container">
          <Link href="/account" className="sdm-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <div className="sdm-schedule__top">
            <div>
              <h1 className="sdm-page-title">{m.schedule.title}</h1>
              <p className="sdm-page-lead">{m.schedule.lead}</p>
            </div>
            <nav className="sdm-schedule__nav" aria-label={m.schedule.title}>
              <Link href={props.prevHref} aria-label={m.schedule.previous} className="sdm-schedule__step">
                <Icon name="chevron" size={16} />
              </Link>
              <span>{props.current ? m.schedule.thisWeek : props.range}</span>
              <Link href={props.nextHref} aria-label={m.schedule.next} className="sdm-schedule__step sdm-schedule__step--next">
                <Icon name="chevron" size={16} />
              </Link>
              {!props.current ? (
                <Link href={props.todayHref} className="sdm-btn sdm-btn--ghost sdm-btn--sm">
                  {m.schedule.today}
                </Link>
              ) : null}
            </nav>
          </div>

          <DayPicker m={m} days={days} />
        </div>
      </header>

      <div className="sdm-container sdm-schedule__body">
        {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
        <AttendPanel attend={props.attend} buttonClass="sdm-btn sdm-btn--primary" />

        {props.failed ? null : <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="sdm-btn sdm-btn--primary sdm-btn--sm" />}

        <p className="sdm-schedule__note">
          <Icon name="mail" size={15} />
          {m.schedule.reminder}
        </p>
      </div>
    </div>
  );
}

