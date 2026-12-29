import { SmartLink } from '@/components/SmartLink';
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
import { getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { SaleCountdown } from '@/components/SaleCountdown';
import { Icon } from './_icons';
import { Action, Grid, Heading, Section, cx, toLines } from './_shared';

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

interface PlanView {
  key: string;
  block?: string;
  name?: string;
  price?: string;
  period?: string;
  lines: { text: string; href?: string }[];
  action?: string;
  href?: string | null;
  best: boolean;
  sale?: { was: string; save: string; endsAt: string } | null;
}

export function Pricing({ section, settings, blocks, platform }: WidgetProps<PricingSettings>) {
  const m = getMessages(platform.locale);
  const live = resolvedPlans(section.resolved);
  if (live && !live.length) return null;
  if (!live && !blocks.length) return null;

  const featured = live ? featuredPlan(live) : null;
  const plans: PlanView[] = live
    ? live.map((plan: PlanCard) => ({
        key: plan.id,
        name: plan.title,
        price: planPrice(plan, platform.locale),
        period: planPeriod(plan, platform.locale),
        lines: [
          ...(plan.scope === 'ALL' ? [{ text: m.theme.allCourses }] : []),
          ...plan.courses.map((course) => ({
            text: course.title,
            href: course.href,
          })),
          { text: planAccess(plan, platform.locale) },
        ],
        action: m.course.subscribeTo(plan.title),
        href: plan.checkoutHref,
        best: plan.id === featured,
        sale: planSale(plan, platform.locale),
      }))
    : blocks.map((block) => {
        const plan = block.settings as PlanBlock;
        return {
          key: block.id,
          block: block.id,
          name: plan.name,
          price: plan.price,
          period: plan.period,
          lines: toLines(plan.features).map((text) => ({ text })),
          action: plan.buttonLabel,
          href: plan.buttonHref,
          best: Boolean(plan.featured),
        };
      });

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align="center" />
      <div style={planGroupStyle(settings, plans.length)}>
        <Grid columns={live ? planColumns(settings.columns, plans.length) : (settings.columns ?? plans.length)} className="rwq-plans">
          {plans.map((plan) => (
            <article
              key={plan.key}
              data-academyos-block={plan.block}
              data-sale={plan.sale ? '' : undefined}
              className={cx('rwq-plan', plan.best && 'rwq-plan--best')}
            >
              <header className="rwq-plan__head">
                {plan.name && <h3>{plan.name}</h3>}
                {plan.sale ? (
                  <span className="sc-sale-badge">{m.sale.badge}</span>
                ) : plan.best && live ? (
                  <span className="rwq-chip rwq-chip--primary">{m.course.best}</span>
                ) : null}
              </header>
              {plan.price && (
                <p className="rwq-plan__price">
                  <b dir="auto">{plan.price}</b>
                  {plan.period && <span>{live ? plan.period : `/ ${plan.period}`}</span>}
                </p>
              )}
              {plan.sale ? (
                <div className="rwq-plan__sale">
                  <p className="sc-sale-was">
                    <s>{plan.sale.was}</s>
                    <span>{plan.sale.save}</span>
                  </p>
                  <SaleCountdown endsAt={plan.sale.endsAt} compact />
                </div>
              ) : null}
              {plan.lines.length > 0 && (
                <ul className="rwq-plan__list">
                  {plan.lines.map((line, index) => (
                    <li key={index}>
                      <Icon name="check" size={17} />
                      {line.href ? <SmartLink href={line.href}>{line.text}</SmartLink> : <span>{line.text}</span>}
                    </li>
                  ))}
                </ul>
              )}
              <div className="rwq-plan__action">
                <Action label={plan.action} href={plan.href} variant={plan.best ? 'primary' : 'ghost'} />
              </div>
            </article>
          ))}
        </Grid>
      </div>
    </Section>
  );
}
