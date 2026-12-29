import Link from 'next/link';
import type { ReactNode } from 'react';
import { SCHEDULE_SLUG } from '@/lib/schedule-types';
import { EXAMS_SLUG, ORDERS_SLUG, PRACTICE_SLUG } from '@/lib/routes';
import type { Messages } from '@/lib/i18n';
import { Icon } from '../widgets/_icons';

type Active = 'account' | 'orders' | 'exams' | 'schedule' | 'practice';

export function AcctNav({ m, active, practice, children }: { m: Messages; active: Active; practice?: boolean; children?: ReactNode }) {
  const links: { key: Active; href: string; label: string; icon: 'book' | 'cart' | 'pen' | 'cal' | 'spark' }[] = [
    { key: 'account', href: '/account', label: m.account.myCourses, icon: 'book' },
    { key: 'exams', href: EXAMS_SLUG, label: m.common.myExams, icon: 'pen' },
    ...(practice ? [{ key: 'practice' as const, href: PRACTICE_SLUG, label: m.practice.title, icon: 'spark' as const }] : []),
    { key: 'schedule', href: SCHEDULE_SLUG, label: m.schedule.title, icon: 'cal' },
    { key: 'orders', href: ORDERS_SLUG, label: m.orders.title, icon: 'cart' },
  ];

  return (
    <aside className="mtd-acct__nav">
      {children}
      <nav aria-label={m.common.account}>
        {links.map((link) => (
          <Link key={link.key} href={link.href} aria-current={link.key === active ? 'page' : undefined}>
            <Icon name={link.icon} size={18} />
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export function AcctShell({ m, active, practice, children }: { m: Messages; active: Active; practice?: boolean; children: ReactNode }) {
  return (
    <div className="mtn-container mtd-acct">
      <AcctNav m={m} active={active} practice={practice} />
      <div className="mtd-acct__main">{children}</div>
    </div>
  );
}
