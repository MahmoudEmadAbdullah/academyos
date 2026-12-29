import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="sdm-container sdm-plans-page">
      <header className="sdm-heading sdm-heading--center">
        <div className="sdm-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="sdm-heading__title">
            {m.plans.heading[0]}
            <mark className="sdm-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="sdm-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="sdm-me__empty sdm-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="sdm-btn sdm-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="sdm-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`sdm-plan${plan.best ? ' sdm-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="sdm-plan__ribbon sdm-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="sdm-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="sdm-plan__name">{plan.title}</h2>
              <p className="sdm-plan__amount">
                <span className="sdm-plan__price" dir="auto">
                  {plan.price}
                </span>
                <span className="sdm-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="sdm-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="sdm-plans-page__per">{plan.perMonth}</p> : null}

              <div className="sdm-plans-page__covers">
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

              <ul className="sdm-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="sdm-plan__action">
                  <Link href={plan.checkout} className={`sdm-btn ${plan.best || plans.length === 1 ? 'sdm-btn--primary' : 'sdm-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="sdm-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
