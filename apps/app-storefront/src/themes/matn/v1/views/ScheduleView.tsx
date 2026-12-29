import Link from 'next/link';
import type { ScheduleViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { AcctShell } from './_shell';
import { DayAgenda, DayPicker } from '@/views/schedule/DayParts';
import { AttendPanel } from '@/views/schedule/AttendParts';

export function ScheduleView(props: ScheduleViewProps) {
  return (
    <AcctShell m={props.m} active="schedule">
      <Content {...props} />
    </AcctShell>
  );
}

function Content(props: ScheduleViewProps) {
  const { m, days } = props;

  return (
    <div className="mtn-schedule">
      <header className="mtn-me__hero">
        <div className="mtn-container">
          <Link href="/account" className="mtn-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <div className="mtn-schedule__top">
            <div>
              <h1 className="mtn-page-title">{m.schedule.title}</h1>
              <p className="mtn-page-lead">{m.schedule.lead}</p>
            </div>
            <nav className="mtn-schedule__nav" aria-label={m.schedule.title}>
              <Link href={props.prevHref} aria-label={m.schedule.previous} className="mtn-schedule__step">
                <Icon name="chevron" size={16} />
              </Link>
              <span>{props.current ? m.schedule.thisWeek : props.range}</span>
              <Link href={props.nextHref} aria-label={m.schedule.next} className="mtn-schedule__step mtn-schedule__step--next">
                <Icon name="chevron" size={16} />
              </Link>
              {!props.current ? (
                <Link href={props.todayHref} className="mtn-btn mtn-btn--ghost mtn-btn--sm">
                  {m.schedule.today}
                </Link>
              ) : null}
            </nav>
          </div>

          <DayPicker m={m} days={days} />
        </div>
      </header>

      <div className="mtn-container mtn-schedule__body">
        {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
        <AttendPanel attend={props.attend} buttonClass="mtn-btn mtn-btn--primary" />

        {props.failed ? null : <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="mtn-btn mtn-btn--primary mtn-btn--sm" />}

        <p className="mtn-schedule__note">
          <Icon name="mail" size={15} />
          {m.schedule.reminder}
        </p>
      </div>
    </div>
  );
}

