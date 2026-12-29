import Link from 'next/link';
import { COURSES_SLUG, courseHref } from '@/lib/routes';
import type { PlansViewProps } from '@/views';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';
import { PriceText } from '../widgets/_shared';

export function PlansView({ m, plans, selling, hasOffers }: PlansViewProps) {
  return (
    <div className="nqs-container nqs-plans-page">
      <header className="nqs-heading">
        <div className="nqs-heading__text">
          <Eyebrow>{m.plans.title}</Eyebrow>
          <h1 className="nqs-heading__title">
            {m.plans.heading[0]}
            <mark className="nqs-mark">{m.plans.heading[1]}</mark>
            {m.plans.heading[2]}
          </h1>
          <p className="nqs-heading__subtitle">{m.plans.intro}</p>
        </div>
      </header>

      {!hasOffers ? (
        <div className="nqs-me__empty nqs-plans-page__empty">
          <p>{m.plans.emptyBrowse}</p>
          <Link href={COURSES_SLUG} className="nqs-btn nqs-btn--primary">
            {m.plans.browse}
          </Link>
        </div>
      ) : (
        <div className="nqs-plans" style={{ '--cols': Math.min(plans.length, 3) } as React.CSSProperties}>
          {plans.map((plan) => (
            <article key={plan.id} className={`nqs-plan${plan.best ? ' nqs-plan--featured' : ''}`} data-sale={plan.sale ? '' : undefined}>
              {plan.sale ? (
                <span className="nqs-plan__ribbon nqs-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.best ? (
                <span className="nqs-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h2 className="nqs-plan__name">{plan.title}</h2>
              <p className="nqs-plan__amount">
                <span className="nqs-plan__price" dir="auto">
                  <PriceText value={plan.price} />
                </span>
                <span className="nqs-plan__period"> {plan.period}</span>
              </p>
              {plan.sale ? (
                <div className="nqs-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.perMonth ? <p className="nqs-plans-page__per">{plan.perMonth}</p> : null}

              <div className="nqs-plans-page__covers">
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

              <ul className="nqs-plan__list">
                <li>{plan.access}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              {plan.checkout ? (
                <div className="nqs-plan__action">
                  <Link href={plan.checkout} className={`nqs-btn ${plan.best || plans.length === 1 ? 'nqs-btn--primary' : 'nqs-btn--ghost'}`}>
                    {m.course.subscribeTo(plan.title)}
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {hasOffers && !selling ? <p className="nqs-plans-page__note">{m.plans.unavailable}</p> : null}
    </div>
  );
}
