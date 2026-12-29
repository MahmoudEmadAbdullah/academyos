import Link from 'next/link';
import { Cover, Groove } from '../widgets/_art';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, offer, applied, amount, covers, f } = props;

  return (
    <div className="nqs-container nqd-pay">
      <div className="nqd-pay__grid">
        <section aria-labelledby="pay-title">
          <h1 id="pay-title">{m.checkout.pickMethod}</h1>
          <div className="nqd-stepper" aria-label={m.checkout.stepsLabel}>
            <p>
              {m.checkout.steps.map((step, index) => (
                <span key={step} data-on={index < 2 || undefined} aria-current={index === 1 ? 'step' : undefined}>
                  {step}
                </span>
              ))}
            </p>
            <Groove percent={50} />
          </div>
          <p className="nqd-muted">{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>

        <aside className="nqd-summary" aria-label={m.checkout.summary}>
          <div className="nqd-cover">
            <Cover src={props.cover} seed={`course-${props.courseTitle}`} sizes="420px" />
          </div>
          <div className="nqd-summary__in">
            <Link href={courseHref(props.slug)}>
              <b>{offer.title}</b>
            </Link>
            <CheckoutCoupon {...props} />
            <dl>
              <div>
                <dt>{m.checkout.covers}</dt>
                <dd>{covers}</dd>
              </div>
              <div>
                <dt>{m.checkout.duration}</dt>
                <dd>{m.common.period(offer.durationDays)}</dd>
              </div>
              <div>
                <dt>{m.checkout.account}</dt>
                <dd dir="auto">{props.accountName}</dd>
              </div>
              {applied ? (
                <>
                  <div>
                    <dt>{m.checkout.price}</dt>
                    <dd>{f.money(offer.priceMinor, props.currency)}</dd>
                  </div>
                  <div data-discount="">
                    <dt>{m.checkout.discount}</dt>
                    <dd>− {f.money(applied.discountMinor, props.currency)}</dd>
                  </div>
                </>
              ) : null}
            </dl>

            {offer.scope === 'BUNDLE' && offer.courses.length ? (
              <ul className="nqd-checks">
                {offer.courses.map((item) => (
                  <li key={item.slug}>{item.title}</li>
                ))}
              </ul>
            ) : null}

            {props.sale ? (
              <div className="nqd-summary__sale">
                <p className="sc-sale-was">
                  <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
                </p>
                <SaleCountdown endsAt={props.sale.endsAt} compact />
              </div>
            ) : null}

            <p className="nqd-summary__total">
              <span>{m.checkout.total}</span>
              <strong>{amount}</strong>
            </p>
            <p className="nqd-muted">{m.checkout.oneTimeNote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
