import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="adw-container adw-plans-page">
      <header className="adw-heading adw-heading--center">
        <div className="adw-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="adw-heading__title">
            {m.plans.heading[0]}
            <mark className="adw-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="adw-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="adw-me__empty adw-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="adw-btn adw-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="adw-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`adw-plan${plan.best ? ' adw-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="adw-plan__ribbon adw-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="adw-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="adw-plan__name">{plan.title}</h2>
              <p className="adw-plan__amount">
                <span className="adw-plan__price" dir="auto">
                  {plan.price}
                </span>
                <span className="adw-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="adw-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="adw-plans-page__per">{plan.perMonth}</p> : null}

              <div className="adw-plans-page__covers">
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

              <ul className="adw-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="adw-plan__action">
                  <Link href={plan.checkout} className={`adw-btn ${plan.best || plans.length === 1 ? 'adw-btn--primary' : 'adw-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="adw-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
