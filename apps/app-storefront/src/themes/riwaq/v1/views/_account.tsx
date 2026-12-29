import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/account/actions';
import { EXAMS_SLUG, ORDERS_SLUG, PRACTICE_SLUG } from '@/lib/routes';
import type { Messages } from '@/lib/i18n';
import { Icon, type IconName } from '../widgets/_icons';
import { cx } from '../widgets/_shared';
import { SCHEDULE_SLUG } from '@/lib/schedule-types';

export type AccountPage = 'account' | 'practice' | 'exams' | 'orders' | 'schedule';

export function AccountShell({ m, active, children }: { m: Messages; active?: AccountPage; children: ReactNode }) {
  const items: {
    key: AccountPage | 'courses' | 'certificates';
    href: string;
    icon: IconName;
    label: string;
  }[] = [
    {
      key: 'account',
      href: '/account',
      icon: 'spark',
      label: m.common.account,
    },
    {
      key: 'courses',
      href: '/account#my-courses',
      icon: 'book',
      label: m.account.myCourses,
    },
    {
      key: 'practice',
      href: PRACTICE_SLUG,
      icon: 'target',
      label: m.practice.title,
    },
    {
      key: 'schedule',
      href: SCHEDULE_SLUG,
      icon: 'clock',
      label: m.schedule.title,
    },
    { key: 'exams', href: EXAMS_SLUG, icon: 'award', label: m.exams.title },
    { key: 'orders', href: ORDERS_SLUG, icon: 'check', label: m.orders.title },
    {
      key: 'certificates',
      href: '/account#my-certificates',
      icon: 'shield',
      label: m.account.myCertificates,
    },
  ];

  return (
    <div className="rwq-container rwq-acct">
      <nav className="rwq-acct__nav" aria-label={m.common.account}>
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={cx('rwq-acct__link', item.key === active && 'is-on')}
            aria-current={item.key === active ? 'page' : undefined}
          >
            <Icon name={item.icon} size={18} />
            {item.label}
          </Link>
        ))}
        <form action={logoutAction} className="rwq-acct__out">
          <button type="submit" className="rwq-acct__link">
            <Icon name="close" size={18} />
            {m.account.signOut}
          </button>
        </form>
      </nav>
      <div className="rwq-acct__main">{children}</div>
    </div>
  );
}

export function AccountHead({ title, lead, aside }: { title: ReactNode; lead?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="rwq-acct__head">
      <div>
        <h1>{title}</h1>
        {lead ? <p>{lead}</p> : null}
      </div>
      {aside}
    </header>
  );
}
