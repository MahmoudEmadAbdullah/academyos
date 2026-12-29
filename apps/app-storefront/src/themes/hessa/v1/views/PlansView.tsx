import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';
import { PriceText } from '../widgets/_shared';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="hsa-container hsa-plans-page">
      <header className="hsa-heading">
        <div className="hsa-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="hsa-heading__title">
            {m.plans.heading[0]}
            <mark className="hsa-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="hsa-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="hsa-me__empty hsa-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="hsa-btn hsa-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="hsa-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`hsa-plan${plan.best ? ' hsa-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="hsa-plan__ribbon hsa-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="hsa-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="hsa-plan__name">{plan.title}</h2>
              <p className="hsa-plan__amount">
                <span className="hsa-plan__price" dir="auto">
                  <PriceText value={plan.price} />
                </span>
                <span className="hsa-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="hsa-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="hsa-plans-page__per">{plan.perMonth}</p> : null}

              <div className="hsa-plans-page__covers">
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

              <ul className="hsa-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="hsa-plan__action">
                  <Link href={plan.checkout} className={`hsa-btn ${plan.best || plans.length === 1 ? 'hsa-btn--primary' : 'hsa-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="hsa-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
