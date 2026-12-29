import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { Eyebrow, cx } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="rwq-plans-page">
      <header className="rwq-phead">
        <div className="rwq-phead__paper" aria-hidden="true" />
        <div className="rwq-glow rwq-phead__glow" aria-hidden="true" />
        <div className="rwq-container rwq-phead__inner rwq-phead__inner--center">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="rwq-phead__title">
            {m.plans.heading[0]}
            <mark className="rwq-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="rwq-phead__lead">{m.plans.intro}</p>
        </div>
      </header>

      <div className="rwq-container rwq-plans-page__body">
        {!hasOffers ? (
          <div className="rwq-empty">
            <Icon name="book" size={30} />
            <p>{m.plans.emptyBrowse}</p>
            <Link href={COURSES_SLUG} className="rwq-btn rwq-btn--primary">
              {m.plans.browse}
            </Link>
          </div>
        ) : (
          <div className="rwq-grid rwq-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
            {plans.map((plan) => (
              <article key={plan.id} className={cx('rwq-plan', plan.best && 'rwq-plan--best')} data-sale={plan.sale ? '' : undefined}>
                <header className="rwq-plan__head">
                  <h2>{plan.title}</h2>
                  {plan.sale ? (
                    <span className="sc-sale-badge">{m.sale.badge}</span>
                  ) : plan.best ? (
                    <span className="rwq-chip rwq-chip--primary">{m.course.best}</span>
                  ) : null}
                </header>
                <p className="rwq-plan__price">
                  <b dir="auto">{plan.price}</b>
                  <span>{plan.period}</span>
                </p>
                {plan.sale ? (
                  <div className="rwq-plan__sale">
                    <p className="sc-sale-was">
                      <s>{plan.sale.was}</s>
                      <span>{plan.sale.save}</span>
                    </p>
                    <SaleCountdown endsAt={plan.sale.endsAt} compact />
                  </div>
                ) : null}
                {plan.perMonth ? <p className="rwq-plan__per">{plan.perMonth}</p> : null}

                <div className="rwq-plan__covers">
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

                <ul className="rwq-plan__list">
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
                  <div className="rwq-plan__action">
                    <Link href={plan.checkout} className={cx('rwq-btn', plan.best || plans.length === 1 ? 'rwq-btn--primary' : 'rwq-btn--ghost')}>
                      {m.course.subscribeTo(plan.title)}
                    </Link>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}

        {hasOffers && !selling ? <p className="rwq-note rwq-plans-page__note">{m.plans.unavailable}</p> : null}
      </div>
    </div>
  );
}
