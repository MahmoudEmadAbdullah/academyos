import Link from 'next/link';
import { Media } from '../widgets/_art';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, f, offer, applied, amount, covers } = props;

  return (
    <div className="sdm-container sdm-checkout">
      <header className="sdm-checkout__head">
        <Link href={courseHref(props.slug)} className="sdm-orders__back">
          <span aria-hidden="true">→</span> {props.courseTitle}
        </Link>
        <h1>{m.checkout.title}</h1>

        <ol className="sdm-checkout__steps" aria-label={m.checkout.stepsLabel}>
          {m.checkout.steps.map((step, index) => (
            <li key={step} data-state={index === 0 ? 'done' : index === 1 ? 'now' : 'next'} aria-current={index === 1 ? 'step' : undefined}>
              <i aria-hidden="true">{index === 0 ? '✓' : f.number(index + 1)}</i>
              {step}
            </li>
          ))}
        </ol>
      </header>

      <div className="sdm-checkout__grid">
        <aside className="sdm-receipt" aria-label={m.checkout.summary}>
          <div className="sdm-receipt__cover">
            <Media src={props.cover} alt="" seed={`course-${props.courseTitle}`} width={640} height={360} />
            <div>
              <small>{m.checkout.summary}</small>
              <b>{offer.title}</b>
            </div>
          </div>

          <dl className="sdm-receipt__rows">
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
                <div className="sdm-receipt__discount">
                  <dt>{m.checkout.discount}</dt>
                  <dd>− {f.money(applied.discountMinor, props.currency)}</dd>
                </div>
              </>
            ) : null}
          </dl>

          {offer.scope === 'BUNDLE' && offer.courses.length ? (
            <ul className="sdm-receipt__courses">
              {offer.courses.map((item) => (
                <li key={item.slug}>{item.title}</li>
              ))}
            </ul>
          ) : null}

          <CheckoutCoupon {...props} />

          {props.sale ? (
            <div className="sdm-receipt__sale">
              <p className="sc-sale-was">
                <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
              </p>
              <SaleCountdown endsAt={props.sale.endsAt} compact />
            </div>
          ) : null}

          <p className="sdm-receipt__total">
            <span>{m.checkout.total}</span>
            <strong>{amount}</strong>
          </p>
          <p className="sdm-receipt__note">{m.checkout.oneTimeNote}</p>
        </aside>

        <section className="sdm-checkout__pay" aria-labelledby="pay-title">
          <h2 id="pay-title">{m.checkout.pickMethod}</h2>
          <p>{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>
      </div>
    </div>
  );
}
