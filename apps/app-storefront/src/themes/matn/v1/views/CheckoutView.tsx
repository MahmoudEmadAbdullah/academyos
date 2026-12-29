import Link from 'next/link';
import { Cover } from '../widgets/_art';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, offer, applied, amount, covers, f } = props;

  return (
    <div className="mtn-container mtd-pay">
      <div className="mtd-pay__grid">
        <section aria-labelledby="pay-title">
          <ol className="mtd-stepbars" aria-label={m.checkout.stepsLabel}>
            {m.checkout.steps.map((step, index) => (
              <li key={step} data-state={index < 1 ? 'done' : index === 1 ? 'now' : undefined} aria-current={index === 1 ? 'step' : undefined}>
                {step}
              </li>
            ))}
          </ol>
          <h1 id="pay-title">{m.checkout.pickMethod}</h1>
          <p className="mtd-muted">{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>

        <aside className="mtd-summary mtd-ticket" aria-label={m.checkout.summary}>
          <div className="mtd-ticket__part mtd-ticket__head">
            <Cover src={props.cover} title={props.courseTitle} sizes="96px" />
            <Link href={courseHref(props.slug)}>
              <b>{offer.title}</b>
              <small>{props.courseTitle}</small>
            </Link>
          </div>
          <div className="mtd-ticket__cut" aria-hidden="true" />
          <div className="mtd-ticket__part mtd-summary__in">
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
              <ul className="mtd-checks">
                {offer.courses.map((item) => (
                  <li key={item.slug}>{item.title}</li>
                ))}
              </ul>
            ) : null}

            {props.sale ? (
              <div className="mtd-summary__sale">
                <p className="sc-sale-was">
                  <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
                </p>
                <SaleCountdown endsAt={props.sale.endsAt} compact />
              </div>
            ) : null}

            <p className="mtd-summary__total">
              <span>{m.checkout.total}</span>
              <strong>{amount}</strong>
            </p>
            <p className="mtd-muted">{m.checkout.oneTimeNote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
