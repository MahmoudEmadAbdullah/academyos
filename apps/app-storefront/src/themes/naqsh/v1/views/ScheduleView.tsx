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
    <div className="nqs-schedule">
      <header className="nqs-me__hero">
        <div className="nqs-container">
          <Link href="/account" className="nqs-orders__back">
            <span aria-hidden="true">→</span> {m.exams.back}
          </Link>
          <div className="nqs-schedule__top">
            <div>
              <h1 className="nqs-page-title">{m.schedule.title}</h1>
              <p className="nqs-page-lead">{m.schedule.lead}</p>
            </div>
            <nav className="nqs-schedule__nav" aria-label={m.schedule.title}>
              <Link href={props.prevHref} aria-label={m.schedule.previous} className="nqs-schedule__step">
                <Icon name="chevron" size={16} />
              </Link>
              <span>{props.current ? m.schedule.thisWeek : props.range}</span>
              <Link href={props.nextHref} aria-label={m.schedule.next} className="nqs-schedule__step nqs-schedule__step--next">
                <Icon name="chevron" size={16} />
              </Link>
              {!props.current ? (
                <Link href={props.todayHref} className="nqs-btn nqs-btn--ghost nqs-btn--sm">
                  {m.schedule.today}
                </Link>
              ) : null}
            </nav>
          </div>

          <DayPicker m={m} days={days} />
        </div>
      </header>

      <div className="nqs-container nqs-schedule__body">
        {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
        <AttendPanel attend={props.attend} buttonClass="nqs-btn nqs-btn--primary" />

        {props.failed ? null : <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="nqs-btn nqs-btn--primary nqs-btn--sm" />}

        <p className="nqs-schedule__note">
          <Icon name="mail" size={15} />
          {m.schedule.reminder}
        </p>
      </div>
    </div>
  );
}

