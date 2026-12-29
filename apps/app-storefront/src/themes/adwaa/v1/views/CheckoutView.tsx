import Link from 'next/link';
import { SafeImage } from '@/components/SafeImage';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, f, offer, applied, amount, covers } = props;

  return (
    <div className="adw-container adw-checkout">
      <header className="adw-checkout__head">
        <Link href={courseHref(props.slug)} className="adw-orders__back">
          <span aria-hidden="true">→</span> {props.courseTitle}
        </Link>
        <h1>{m.checkout.title}</h1>

        <ol className="adw-checkout__steps" aria-label={m.checkout.stepsLabel}>
          {m.checkout.steps.map((step, index) => (
            <li key={step} data-state={index === 0 ? 'done' : index === 1 ? 'now' : 'next'} aria-current={index === 1 ? 'step' : undefined}>
              <i aria-hidden="true">{index === 0 ? '✓' : f.number(index + 1)}</i>
              {step}
            </li>
          ))}
        </ol>
      </header>

      <div className="adw-checkout__grid">
        <aside className="adw-receipt" aria-label={m.checkout.summary}>
          <div className="adw-receipt__cover">
            <SafeImage src={props.cover} alt="" width={640} height={360} fallback={null} />
            <div>
              <small>{m.checkout.summary}</small>
              <b>{offer.title}</b>
            </div>
          </div>

          <dl className="adw-receipt__rows">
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
                <div className="adw-receipt__discount">
                  <dt>{m.checkout.discount}</dt>
                  <dd>− {f.money(applied.discountMinor, props.currency)}</dd>
                </div>
              </>
            ) : null}
          </dl>

          {offer.scope === 'BUNDLE' && offer.courses.length ? (
            <ul className="adw-receipt__courses">
              {offer.courses.map((item) => (
                <li key={item.slug}>{item.title}</li>
              ))}
            </ul>
          ) : null}

          <CheckoutCoupon {...props} />

          {props.sale ? (
            <div className="adw-receipt__sale">
              <p className="sc-sale-was">
                <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
              </p>
              <SaleCountdown endsAt={props.sale.endsAt} compact />
            </div>
          ) : null}

          <p className="adw-receipt__total">
            <span>{m.checkout.total}</span>
            <strong>{amount}</strong>
          </p>
          <p className="adw-receipt__note">{m.checkout.oneTimeNote}</p>
        </aside>

        <section className="adw-checkout__pay" aria-labelledby="pay-title">
          <h2 id="pay-title">{m.checkout.pickMethod}</h2>
          <p>{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>
      </div>
    </div>
  );
}
