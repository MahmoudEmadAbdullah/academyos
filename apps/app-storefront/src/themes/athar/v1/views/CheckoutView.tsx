import Link from 'next/link';
import { Media } from '../widgets/_art';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, f, offer, applied, amount, covers } = props;

  return (
    <div className="atr-container ath-pay">
      <ol className="ath-stepper" aria-label={m.checkout.stepsLabel}>
        {m.checkout.steps.map((step, index) => (
          <li key={step} data-on={index < 2 || undefined} aria-current={index === 1 ? 'step' : undefined}>
            <b aria-hidden="true">{index === 0 ? '✓' : f.number(index + 1)}</b>
            {step}
          </li>
        ))}
      </ol>

      <div className="ath-pay__grid">
        <section aria-labelledby="pay-title">
          <h1 id="pay-title">{m.checkout.pickMethod}</h1>
          <p className="ath-muted">{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>

        <aside className="ath-summary" aria-label={m.checkout.summary}>
          <div className="ath-cover ath-cover--wide">
            <Media src={props.cover} alt="" seed={`course-${props.courseTitle}`} width={840} height={350} />
          </div>
          <div className="ath-summary__in">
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
              <ul className="ath-checks">
                {offer.courses.map((item) => (
                  <li key={item.slug}>{item.title}</li>
                ))}
              </ul>
            ) : null}

            {props.sale ? (
              <div className="ath-summary__sale">
                <p className="sc-sale-was">
                  <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
                </p>
                <SaleCountdown endsAt={props.sale.endsAt} compact />
              </div>
            ) : null}

            <p className="ath-summary__total">
              <span>{m.checkout.total}</span>
              <strong>{amount}</strong>
            </p>
            <p className="ath-muted">{m.checkout.oneTimeNote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
