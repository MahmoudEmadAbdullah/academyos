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
import { Action, Heading, Section, toLines } from './_shared';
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
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align="center" />
      <div
        className="atr-plans"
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
            <article key={block.id} data-academyos-block={block.id} className={`atr-plan${plan.featured ? ' atr-plan--featured' : ''}`}>
              {plan.featured && <span className="atr-plan__ribbon">{m.theme.mostChosen}</span>}
              {plan.name && <h3 className="atr-plan__name">{plan.name}</h3>}
              {plan.price && (
                <p className="atr-plan__amount">
                  <span className="atr-plan__price" dir="auto">
                    {plan.price}
                  </span>
                  {plan.period && <span className="atr-plan__period"> / {plan.period}</span>}
                </p>
              )}
              {features.length > 0 && (
                <ul className="atr-plan__list">
                  {features.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              )}
              <div className="atr-plan__action">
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
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align="center" />
      <div
        className="atr-plans"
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
            <article key={plan.id} className={`atr-plan${plan.id === featured ? ' atr-plan--featured' : ''}`} data-sale={sale ? '' : undefined}>
              {sale ? (
                <span className="atr-plan__ribbon atr-plan__ribbon--sale">{m.sale.badge}</span>
              ) : plan.id === featured && plans.length > 1 ? (
                <span className="atr-plan__ribbon">{m.course.best}</span>
              ) : null}
              <h3 className="atr-plan__name">{plan.title}</h3>
              <p className="atr-plan__amount">
                <span className="atr-plan__price" dir="auto">
                  {planPrice(plan, locale)}
                </span>
                <span className="atr-plan__period"> / {planPeriod(plan, locale)}</span>
              </p>
              {sale ? (
                <div className="atr-plan__sale">
                  <p className="sc-sale-was">
                    <s>{sale.was}</s>
                    <span>{sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={sale.endsAt} compact />
                </div>
              ) : null}

              <div className="atr-plans-page__covers">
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

              <ul className="atr-plan__list">
                <li>{planAccess(plan, locale)}</li>
                <li>{m.course.oneTime}</li>
              </ul>

              <div className="atr-plan__action">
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
