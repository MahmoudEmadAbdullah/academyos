import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="atr-container atr-plans-page">
      <header className="atr-heading atr-heading--center">
        <div className="atr-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="atr-heading__title">
            {m.plans.heading[0]}
            <mark className="atr-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="atr-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="atr-me__empty atr-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="atr-btn atr-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="atr-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`atr-plan${plan.best ? ' atr-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="atr-plan__ribbon atr-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="atr-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="atr-plan__name">{plan.title}</h2>
              <p className="atr-plan__amount">
                <span className="atr-plan__price" dir="auto">
                  {plan.price}
                </span>
                <span className="atr-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="atr-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="atr-plans-page__per">{plan.perMonth}</p> : null}

              <div className="atr-plans-page__covers">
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

              <ul className="atr-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="atr-plan__action">
                  <Link href={plan.checkout} className={`atr-btn ${plan.best || plans.length === 1 ? 'atr-btn--primary' : 'atr-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="atr-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
