import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';
import { PriceText } from '../widgets/_shared';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="mtn-container mtn-plans-page">
      <header className="mtn-heading">
        <div className="mtn-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="mtn-heading__title">
            {m.plans.heading[0]}
            <mark className="mtn-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="mtn-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="mtn-me__empty mtn-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="mtn-btn mtn-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="mtn-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`mtn-plan${plan.best ? ' mtn-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="mtn-plan__ribbon mtn-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="mtn-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="mtn-plan__name">{plan.title}</h2>
              <p className="mtn-plan__amount">
                <span className="mtn-plan__price" dir="auto">
                  <PriceText value={plan.price} />
                </span>
                <span className="mtn-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="mtn-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="mtn-plans-page__per">{plan.perMonth}</p> : null}

              <div className="mtn-plans-page__covers">
                <p>{plan.scope === 'ALL' ? m.course.coversAll : m.plans.opensPlain}</p>
                {plan.courses.length ? (
                  <ol>
                    {plan.courses.map((course) => (
                      <li key={course.slug}>
                        <Link href={courseHref(course.slug)}>{course.title}</Link>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>

              <ul className="mtn-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="mtn-plan__action">
                  <Link href={plan.checkout} className={`mtn-btn ${plan.best || plans.length === 1 ? 'mtn-btn--primary' : 'mtn-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="mtn-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
