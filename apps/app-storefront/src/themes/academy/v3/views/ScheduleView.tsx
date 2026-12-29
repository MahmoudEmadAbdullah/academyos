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
          <nav className="acd-week-nav" aria-label={m.schedule.title}>
            <Link href={props.prevHref} className="acd-week-nav__step" aria-label={m.schedule.previous}>
              <Icon name="chevron" size={16} />
            </Link>
            <span className="acd-week-nav__range">{props.current ? m.schedule.thisWeek : props.range}</span>
            <Link href={props.nextHref} className="acd-week-nav__step acd-week-nav__step--next" aria-label={m.schedule.next}>
              <Icon name="chevron" size={16} />
            </Link>
            {!props.current ? (
              <Link href={props.todayHref} className="acd-btn acd-btn--ghost acd-btn--sm">
                {m.schedule.today}
              </Link>
            ) : null}
          </nav>
        }
      />

      {props.failed ? <p className="sc-auth__error">{m.errors.network}</p> : null}
      <AttendPanel attend={props.attend} buttonClass="acd-btn acd-btn--primary" />

      <DayPicker m={m} days={days} />
      {props.failed ? null : (
        <DayAgenda m={m} day={props.selected} upcoming={props.upcoming} buttonClass="acd-btn acd-btn--primary acd-btn--sm" />
      )}

      <p className="acd-note acd-agenda__note">
        <Icon name="mail" size={14} />
        {m.schedule.reminder}
      </p>
    </AccountShell>
  );
}

