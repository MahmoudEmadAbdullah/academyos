import Link from 'next/link';
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { CategoryCard, CategoryChip, CategoryGroup, CategoryNav, Crumb } from '@/lib/category-types';
import { formatFor } from '@/lib/i18n/format';
import type { Messages } from '@/lib/i18n';

export function CategoryFilter({ nav, className }: { nav: CategoryNav | null | undefined; className?: string }) {
  if (!nav) return null;
  return (
    <nav className={['sc-cats', className].filter(Boolean).join(' ')} aria-label={nav.label}>
      <ChipRow chips={nav.roots} level="one" />
      {nav.children.length ? <ChipRow chips={nav.children} level="two" /> : null}
    </nav>
  );
}

function ChipRow({ chips, level }: { chips: CategoryChip[]; level: 'one' | 'two' }) {
  return (
    <ul className={`sc-cats__row sc-cats__row--${level}`}>
      {chips.map((chip) => (
        <li key={chip.href}>
          <Link
            href={chip.href}
            className="sc-cats__chip"
            aria-current={chip.active ? 'page' : undefined}
            data-active={chip.active ? '' : undefined}
            scroll={false}
          >
            <span className="sc-cats__label">{chip.label}</span>
            {chip.count !== null ? <span className="sc-cats__count">{chip.count}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CrumbTrail({ crumbs, separator }: { crumbs: readonly Crumb[]; separator: ReactNode }) {
  return (
    <>
      {crumbs.map((crumb) => (
        <Fragment key={crumb.href}>
          <Link href={crumb.href} className="sc-crumb">
            {crumb.label}
          </Link>
          {separator}
        </Fragment>
      ))}
    </>
  );
}

export const BOARD_MAX_TABS = 6;

export function CategoryBoard({
  id,
  groups,
  layout,
  openStage,
  showCount,
  m,
  locale,
}: {
  id: string;
  groups: readonly CategoryGroup[];
  layout?: string;
  openStage?: string;
  showCount?: boolean;
  m: Messages;
  locale: string;
}) {
  if (!groups.length) return null;
  const digits = formatFor(locale === 'en' ? 'en' : 'ar').number;
  const count = (item: CategoryCard) => (showCount === false ? null : m.categories.courses(item.courses));

  if (layout === 'cards') {
    return (
      <div className="sc-board sc-board--cards">
        {groups.map((group) => (
          <article key={group.id} className="sc-board__card">
            <Link href={group.href} className="sc-board__cover" aria-hidden="true" tabIndex={-1}>
              <SafeImage src={group.cover ?? undefined} alt="" width={640} height={360} className="sc-board__img" fallback={<span className="sc-board__art" />} />
            </Link>
            <div className="sc-board__body">
              <h3 className="sc-board__title">
                <Link href={group.href}>{group.name}</Link>
              </h3>
              {group.description ? <p className="sc-board__desc">{group.description}</p> : null}
              {count(group) ? <p className="sc-board__count">{count(group)}</p> : null}
              {group.children.length ? (
                <ul className="sc-board__links">
                  {group.children.map((child) => (
                    <li key={child.id}>
                      <Link href={child.href}>{child.shortName || child.name}</Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    );
  }

  const tabs = groups.slice(0, BOARD_MAX_TABS);
  const nested = tabs.some((group) => group.children.length);
  const name = `sc-board-${id}`;
  const open = Math.max(0, openStage ? tabs.findIndex((group) => group.id === openStage || group.children.some((child) => child.id === openStage)) : 0);
  const items = (group: CategoryGroup) => (group.children.length ? group.children : [group]);

  if (!nested || tabs.length === 1) {
    const flat = nested ? items(tabs[0]) : tabs;
    return (
      <div className="sc-board">
        <div className="sc-board__panel" data-solo="">
          {flat.map((item, order) => (
            <BoardItem key={item.id} item={item} order={order} digits={digits} count={count(item)} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="sc-board">
      <div className="sc-board__tabs" role="radiogroup">
        {tabs.map((group, index) => (
          <label key={group.id} className="sc-board__tab">
            <input type="radio" name={name} value={index} defaultChecked={index === open} />
            <span>{group.shortName || group.name}</span>
          </label>
        ))}
      </div>
      {tabs.map((group, index) => (
        <div key={group.id} className="sc-board__panel" data-panel={index}>
          {items(group).map((item, order) => (
            <BoardItem key={item.id} item={item} order={order} digits={digits} count={count(item)} />
          ))}
          {group.children.length ? (
            <Link href={group.href} className="sc-board__all">
              {m.categories.allIn(group.shortName || group.name)}
            </Link>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function BoardItem({ item, order, digits, count }: { item: CategoryCard; order: number; digits: (n: number) => string; count: string | null }) {
  return (
    <Link href={item.href} className="sc-board__item" style={{ '--i': order } as CSSProperties}>
      <span className="sc-board__num" aria-hidden="true">
        {digits(order + 1)}
      </span>
      <span className="sc-board__text">
        <b>{item.name}</b>
        {count ? <small>{count}</small> : null}
      </span>
      <span className="sc-board__go" aria-hidden="true">
        ‹
      </span>
    </Link>
  );
}
