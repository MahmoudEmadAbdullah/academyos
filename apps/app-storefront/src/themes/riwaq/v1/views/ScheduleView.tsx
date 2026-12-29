import Link from 'next/link';
import type { ScheduleViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { AccountHead, AccountShell } from './_account';
import { DayAgenda, DayPicker } from '@/views/schedule/DayParts';
import { AttendPanel } from '@/views/schedule/AttendParts';

export function ScheduleView(props: ScheduleViewProps) {
  const { m, days } = props;

  return (
    <AccountShell m={m} active="schedule">
      <AccountHead
        title={m.schedule.title}
        lead={<span>{m.schedule.lead}</span>}
        aside={
          <nav className="rwq-week-nav" aria-label={m.schedule.title}>
            <Link href={props.prevHref} className="rwq-week-nav__step" aria-label={m.schedule.previous}>
              <Icon name="chevron" size={16} />
            </Link>
            <span className="rwq-week-nav__range">{props.current ? m.schedule.thisWeek : props.range}</span>
            <Link href={props.nextHref} className="rwq-week-nav__step rwq-week-nav__step--next" aria-label={m.schedule.next}>
              <Icon name="chevron" size={16} />
            </Link>
            {!props.current ? (
              <Link href={props.todayHref} className="rwq-btn rwq-btn--ghost rwq-btn--sm">
                {m.schedule.today}
              </Link>
            ) : null}
          </nav>
        }
      />

      {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
      <AttendPanel attend={props.attend} buttonClass="rwq-btn rwq-btn--primary" />

      <DayPicker m={m} days={days} />
      {props.failed ? null : (
        <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="rwq-btn rwq-btn--primary rwq-btn--sm" />
      )}

      <p className="rwq-note rwq-agenda__note">
        <Icon name="mail" size={14} />
        {m.schedule.reminder}
      </p>
    </AccountShell>
  );
}

