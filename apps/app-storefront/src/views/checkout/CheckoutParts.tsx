import Link from 'next/link';
import { createOrderAction } from '@/app/checkout/actions';
import { SubmitButton } from '@/app/checkout/submit-button';
import { TrackMethod } from '@/app/checkout/track-method';
import { checkoutHref } from '@/lib/routes';
import type { CheckoutViewProps } from './model';

export function CheckoutForm({
  m,
  slug,
  offer,
  applied,
  methods,
  gateways,
  manual,
  firstMethod,
  amount,
  error,
}: CheckoutViewProps) {
  const methodCard = (method: CheckoutViewProps['methods'][number]) => (
    <label key={method._id} className="sc-method">
      <input
        type="radio"
        name="method"
        value={method._id}
        data-kind={method.kind}
        defaultChecked={method._id === firstMethod}
        required
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sc-method__mark" src={method.logo} alt="" aria-hidden="true" width={44} height={44} />
      <span className="sc-method__text">
        <span className="sc-method__name">{method.label ?? method.name}</span>
        <span className="sc-method__hint">{method.tagline}</span>
      </span>
      <span className="sc-method__badge" data-kind={method.kind}>
        {method.kind === 'GATEWAY' ? m.checkout.instant : m.checkout.afterReview}
      </span>
      <span className="sc-method__check" aria-hidden="true" />
    </label>
  );

  return (
    <form action={createOrderAction} className="sc-checkout__main">
      <input type="hidden" name="course" value={slug} />
      <input type="hidden" name="offer" value={offer._id} />
      {applied ? <input type="hidden" name="coupon" value={applied.code} /> : null}
      <TrackMethod />

      {methods.length ? (
        <fieldset className="sc-methods">
          <legend className="sc-visually-hidden">{m.checkout.method}</legend>

          {gateways.length ? (
            <div className="sc-methods__group">
              <p className="sc-methods__title">{m.checkout.online}</p>
              {gateways.map(methodCard)}
            </div>
          ) : null}

          {manual.length ? (
            <div className="sc-methods__group">
              <p className="sc-methods__title">{gateways.length ? m.checkout.orManual : m.checkout.method}</p>
              {manual.map(methodCard)}
            </div>
          ) : null}
        </fieldset>
      ) : (
        <p className="sc-checkout__empty">{m.checkout.unavailable}</p>
      )}

      {methods.length ? (
        <section className="sc-next" aria-label={m.checkout.nextTitle}>
          <p className="sc-next__title">{m.checkout.nextTitle}</p>

          <ol className="sc-next__steps sc-next__steps--gateway">
            {m.checkout.gatewaySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          <ol className="sc-next__steps sc-next__steps--manual">
            {m.checkout.manualSteps(amount).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      ) : null}

      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="sc-checkout__action">
        <SubmitButton amount={amount} disabled={!methods.length} />
        <p className="sc-checkout__secure">
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          {m.checkout.secure}
        </p>
      </div>
    </form>
  );
}

export function CheckoutCoupon({ m, slug, offer, applied, coupon, couponCode }: CheckoutViewProps) {
  return (
    <>
      {applied ? (
        <div className="sc-coupon sc-coupon--applied">
          <span className="sc-coupon__tag">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                d="M20 12a2 2 0 0 0 0-4V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2a2 2 0 0 1 0 4v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2z"
                transform="translate(0 2)"
              />
              <path d="m9.5 13.5 5-5" transform="translate(0 2)" />
            </svg>
            <span dir="ltr">{applied.code}</span>
          </span>
          <span className="sc-coupon__ok">{m.checkout.couponApplied}</span>
          <Link className="sc-coupon__remove" href={checkoutHref(slug, offer._id)}>
            {m.checkout.couponRemove}
          </Link>
        </div>
      ) : (
        <form action="/checkout" method="get" className="sc-coupon">
          <input type="hidden" name="course" value={slug} />
          <input type="hidden" name="offer" value={offer._id} />
          <label className="sc-visually-hidden" htmlFor="checkout-coupon">
            {m.checkout.couponLabel}
          </label>
          <input
            id="checkout-coupon"
            name="coupon"
            dir="ltr"
            maxLength={40}
            defaultValue={couponCode}
            placeholder={m.checkout.couponLabel}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={coupon && !coupon.ok ? true : undefined}
            aria-describedby={coupon && !coupon.ok ? 'checkout-coupon-error' : undefined}
          />
          <button type="submit">{m.checkout.couponApply}</button>
          {coupon && !coupon.ok ? (
            <p id="checkout-coupon-error" className="sc-coupon__error" role="alert">
              {coupon.message}
            </p>
          ) : null}
        </form>
      )}
    </>
  );
}
