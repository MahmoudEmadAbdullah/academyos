import { Fragment } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

const LOGOS = [
  { name: "Paymob", src: "/payment-logos/paymob.png" },
  { name: "Stripe", src: "/payment-logos/stripe.png" },
  { name: "PayPal", src: "/payment-logos/paypal.png" },
  { name: "InstaPay", src: "/payment-logos/instapay.png" },
] as const;

const COPIES = 4;

export async function PaymentsStrip() {
  const t = await getTranslations("trust");

  return (
    <section className="trust" aria-label={t("aria")}>
      <div className="wrap">
        <p>{t("title")}</p>
      </div>
      <div className="pays-belt">
        <ul className="pays">
          {Array.from({ length: COPIES }, (_, copy) => {
            const hidden = copy > 0 || undefined;
            return (
              <Fragment key={copy}>
                {LOGOS.map((logo) => (
                  <li className="pay" key={logo.name} aria-hidden={hidden}>
                    <Image src={logo.src} alt={hidden ? "" : logo.name} width={120} height={30} />
                  </li>
                ))}
                <li className="pay" aria-hidden={hidden}>
                  <Image className="sq" src="/payment-logos/wallet.svg" alt="" width={30} height={30} unoptimized />
                  {t("wallet")}
                </li>
                <li className="pay" aria-hidden={hidden}>
                  <Image className="sq" src="/payment-logos/bank-transfer.svg" alt="" width={30} height={30} unoptimized />
                  {t("bank")}
                </li>
              </Fragment>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
