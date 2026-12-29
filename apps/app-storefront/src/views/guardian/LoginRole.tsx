import Link from 'next/link';
import { GUARDIAN_SLUG } from '@/lib/guardian-types';
import { getI18n } from '@/lib/i18n/current';
import { getPage } from '@/lib/page-data';
import { ACCOUNT_PAGE_SLUG } from '@/lib/routes';

export async function LoginRole({ active }: { active: 'student' | 'guardian' }) {
  const [{ m }, { platform }] = await Promise.all([getI18n(), getPage('/')]);
  if (platform.guardians === false) return null;
  const items = [
    { key: 'student' as const, href: ACCOUNT_PAGE_SLUG, label: m.guardian.role.student },
    { key: 'guardian' as const, href: GUARDIAN_SLUG, label: m.guardian.role.guardian },
  ];
  return (
    <nav className="sc-role" aria-label={m.guardian.role.label}>
      {items.map((item) =>
        item.key === active ? (
          <span key={item.key} className="sc-role__item" aria-current="page">
            {item.label}
          </span>
        ) : (
          <Link key={item.key} href={item.href} className="sc-role__item">
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}
