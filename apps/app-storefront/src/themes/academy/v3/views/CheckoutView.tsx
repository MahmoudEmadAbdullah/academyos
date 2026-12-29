import Link from 'next/link';
import { courseHref } from '@/lib/routes';
import type { CheckoutViewProps } from '@/views';
import { CheckoutCoupon, CheckoutForm } from '@/views/checkout/CheckoutParts';
import { Media } from '../widgets/_art';
import { Icon } from '../widgets/_icons';
import { SaleCountdown } from '@/components/SaleCountdown';

export function CheckoutView(props: CheckoutViewProps) {
  const { m, f, offer, applied, amount, covers } = props;

  return (
    <div className="acd-container acd-checkout">
      <header className="acd-checkout__head">
        <Link href={courseHref(props.slug)} className="acd-back">
          <Icon name="chevron" size={15} />
          {props.courseTitle}
        </Link>
        <h1>{m.checkout.title}</h1>
        <ol className="acd-steps-bar" aria-label={m.checkout.stepsLabel}>
          {m.checkout.steps.map((step, index) => (
            <li key={step} data-state={index === 0 ? 'done' : index === 1 ? 'now' : 'next'} aria-current={index === 1 ? 'step' : undefined}>
              <i aria-hidden="true">{index === 0 ? <Icon name="check" size={13} /> : f.number(index + 1)}</i>
              {step}
            </li>
          ))}
        </ol>
      </header>

      <div className="acd-checkout__grid">
        <section className="acd-checkout__pay" aria-labelledby="pay-title">
          <h2 id="pay-title">{m.checkout.pickMethod}</h2>
          <p>{m.checkout.activatesOnPay}</p>
          <CheckoutForm {...props} />
        </section>

        <aside className="acd-summary" aria-label={m.checkout.summary}>
          <b className="acd-summary__title">{m.checkout.summary}</b>
          <div className="acd-summary__item">
            <div className="acd-summary__cover">
              <Media src={props.cover} alt="" seed={`course-${props.courseTitle}`} width={240} height={180} />
            </div>
            <div>
              <b>{offer.title}</b>
              <small>{covers}</small>
            </div>
          </div>

          {offer.scope === 'BUNDLE' && offer.courses.length ? (
            <ul className="acd-summary__courses">
              {offer.courses.map((item) => (
                <li key={item.slug}>
                  <Icon name="check" size={15} />
                  {item.title}
                </li>
              ))}
            </ul>
          ) : null}

          <dl className="acd-summary__rows">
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
                <div className="acd-summary__discount">
                  <dt>{m.checkout.discount}</dt>
                  <dd>− {f.money(applied.discountMinor, props.currency)}</dd>
                </div>
              </>
            ) : null}
          </dl>

          <CheckoutCoupon {...props} />

          {props.sale ? (
            <div className="acd-summary__sale">
              <p className="sc-sale-was">
                <span>{m.sale.badge}</span> <s>{props.sale.was}</s>
              </p>
              <SaleCountdown endsAt={props.sale.endsAt} compact />
            </div>
          ) : null}

          <p className="acd-summary__total">
            <span>{m.checkout.total}</span>
            <strong>{amount}</strong>
          </p>
          <p className="acd-summary__note">
            <Icon name="shield" size={15} />
            {m.checkout.oneTimeNote}
          </p>
        </aside>
      </div>
    </div>
  );
}
