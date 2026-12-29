import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties } from 'react';
import { getMessages } from '@/lib/i18n';
import {
  featuredPlan,
  planAccess,
  planColumns,
  planGroupStyle,
  planPeriod,
  planPrice,
  planSale,
  resolvedPlans,
  type PlanCard,
} from '@/lib/plan-cards';
import type { WidgetProps } from '@/types/theme';
import { Action, Heading, PriceText, Section, toLines } from './_shared';
import { SaleCountdown } from '@/components/SaleCountdown';

interface PricingSettings {
  placement?: string;
  width?: string;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  columns?: number;
  background?: string;
}

interface PlanBlock {
  name?: string;
  price?: string;
  period?: string;
  features?: string;
  buttonLabel?: string;
  buttonHref?: string;
  featured?: boolean;
}

export function Pricing({ section, settings, blocks, platform }: WidgetProps<PricingSettings>) {
  const m = getMessages(platform.locale);
  const live = resolvedPlans(section.resolved);
  if (live) return live.length ? <LivePlans settings={settings} plans={live} locale={platform.locale} /> : null;

  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div
        className="mtn-plans"
        style={
          {
            '--cols': planColumns(settings.columns, blocks.length),
            ...planGroupStyle(settings, blocks.length),
          } as CSSProperties
        }
      >
        {blocks.map((block) => {
          const plan = block.settings as PlanBlock;
          const features = toLines(plan.features);
          return (
            <article key={block.id} data-academyos-block={block.id} className={`mtn-plan${plan.featured ? ' mtn-plan--featured' : ''}`}>
              {plan.featured && <span className="mtn-plan__ribbon">{m.theme.mostChosen}</span>}
              {plan.name && <h3 className="mtn-plan__name">{plan.name}</h3>}
              {plan.price && (
                <p className="mtn-plan__amount">
                  <span className="mtn-plan__price" dir="auto">
                    <PriceText value={plan.price} />
                  </span>
                  {plan.period && <span className="mtn-plan__period"> / {plan.period}</span>}
                </p>
              )}
              {features.length > 0 && (
                <ul className="mtn-plan__list">
                  {features.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              )}
              <div className="mtn-plan__action">
                <Action label={plan.buttonLabel} href={plan.buttonHref} variant={plan.featured ? 'primary' : 'ghost'} arrow={plan.featured} />
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function LivePlans({ settings, plans, locale }: { settings: PricingSettings; plans: PlanCard[]; locale: string }) {
  const m = getMessages(locale);
  const featured = featuredPlan(plans);

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div
        className="mtn-plans"
        style={
          {
            '--cols': planColumns(settings.columns, plans.length),
            ...planGroupStyle(settings, plans.length),
          } as CSSProperties
        }
      >
        {plans.map((plan) => {
          const sale = planSale(plan, locale);
          return (
            <article key={plan.id} className={`mtn-plan${plan.id === featured ? ' mtn-plan--featured' : ''}`} data-sale={sale ? '' : undefined}>
              {sale ? (
                <span className="mtn-plan__ribbon mtn-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.id === featured && plans.length > 1 ? (
                <span className="mtn-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h3 className="mtn-plan__name">{plan.title}</h3>
              <p className="mtn-plan__amount">
                <span className="mtn-plan__price" dir="auto">
                  <PriceText value={planPrice(plan, locale)} />
                </span>
                <span className="mtn-plan__period"> / {planPeriod(plan, locale)}</span>
              </p>
              {sale ? (
                <div className="mtn-plan__sale">
                  <p className="sc-sale-was">
                    <s>{sale.was}</s>
                    <span>{sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={sale.endsAt} compact />
                </div>
              ) : null}

              <div className="mtn-plans-page__covers">
                <p>{plan.scope === 'ALL' ? m.course.coversAll : m.plans.opensPlain}</p>
                {plan.courses.length ? (
                  <ol>
                    {plan.courses.map((course) => (
                      <li key={course.slug}>
                        <SmartLink href={course.href}>{course.title}</SmartLink>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>

              <ul className="mtn-plan__list">
                <li>{planAccess(plan, locale)}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              <div className="mtn-plan__action">
                <Action
                  label={m.course.subscribeTo(plan.title)}
                  href={plan.checkoutHref ?? undefined}
                  variant={plan.id === featured ? 'primary' : 'ghost'}
                  arrow={plan.id === featured}
                />
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
