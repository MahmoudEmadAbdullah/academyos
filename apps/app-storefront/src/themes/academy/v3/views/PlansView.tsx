import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { Eyebrow, cx } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="acd-plans-page">
      <header className="acd-phead">
        <div className="acd-phead__paper" aria-hidden="true" />
        <div className="acd-glow acd-phead__glow" aria-hidden="true" />
        <div className="acd-container acd-phead__inner acd-phead__inner--center">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="acd-phead__title">
            {m.plans.heading[0]}
            <mark className="acd-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="acd-phead__lead">{m.plans.intro}</p>
        </div>
      </header>

      <div className="acd-container acd-plans-page__body">
        {!hasOffers ? (
          <div className="acd-empty">
            <Icon name="book" size={30} />
            <p>{m.plans.emptyBrowse}</p>
            <Link href={COURSES_SLUG} className="acd-btn acd-btn--primary">
              {m.plans.browse}
            </Link>
          </div>
        ) : (
          <div className="acd-grid acd-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
            {plans.map((plan) => (
              <article key={plan.id} className={cx('acd-plan', plan.best && 'acd-plan--best')} data-sale={plan.sale ? '' : undefined}>
                <header className="acd-plan__head">
                  <h2>{plan.title}</h2>
                  {plan.sale ? (
                    <span className="sc-sale-badge">{m.sale.badge}</span>
                  ) : plan.best ? (
                    <span className="acd-chip acd-chip--primary">{m.course.best}</span>
                  ) : null}
                </header>
                <p className="acd-plan__price">
                  <b dir="auto">{plan.price}</b>
                  <span>{plan.period}</span>
                </p>
                {plan.sale ? (
                  <div className="acd-plan__sale">
                    <p className="sc-sale-was">
                      <s>{plan.sale.was}</s>
                      <span>{plan.sale.save}</span>
                    </p>
                    <SaleCountdown endsAt={plan.sale.endsAt} compact />
                  </div>
                ) : null}
                {plan.perMonth ? <p className="acd-plan__per">{plan.perMonth}</p> : null}

                <div className="acd-plan__covers">
                  <p>{plan.scope === 'ALL' ? m.course.coversAll : m.plans.opensPlain}</p>
                  {plan.courses.length ? (
                    <ul>
                      {plan.courses.map((course) => (
                        <li key={course.slug}>
                          <Link href={courseHref(course.slug)}>{course.title}</Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <ul className="acd-plan__list">
                  <li>
                    <Icon name="check" size={17} />
                    <span>{plan.access}</span>
                  </li>
                  <li>
                    <Icon name="check" size={17} />
                    <span>{m.course.oneTime}</span>
                  </li>
                </ul>

                {plan.checkout ? (
                  <div className="acd-plan__action">
                    <Link href={plan.checkout} className={cx('acd-btn', plan.best || plans.length === 1 ? 'acd-btn--primary' : 'acd-btn--ghost')}>
                      {m.course.subscribeTo(plan.title)}
                    </Link>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}

        {hasOffers && !selling ? <p className="acd-note acd-plans-page__note">{m.plans.unavailable}</p> : null}
      </div>
    </div>
  );
}
