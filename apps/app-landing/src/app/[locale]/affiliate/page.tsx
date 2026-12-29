import type { Metadata } from "next";
import { IconEyeOff, IconGift, IconShieldCheck, IconWallet } from "@easy-edu/icons";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { Footer } from "@/components/sections/footer";
import { Navbar } from "@/components/sections/navbar";
import { Aurora } from "@/components/ui/aurora";
import { Button } from "@/components/ui/button";
import { ArrowForward } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { affiliateTermsHref, LINKS } from "@/config/links";
import { type Locale, routing } from "@/i18n/routing";
import { getAffiliateProgram, getSiteData, pick } from "@/lib/site-api";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "affiliatePage" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/affiliate`,
      languages: Object.fromEntries(routing.locales.map((option) => [option, `/${option}/affiliate`])),
    },
  };
}

const RULES = [
  { key: "first", icon: IconGift },
  { key: "payout", icon: IconWallet },
  { key: "fair", icon: IconShieldCheck },
  { key: "privacy", icon: IconEyeOff },
] as const;

export default async function AffiliatePage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("affiliatePage");
  const format = await getFormatter();
  const [program, site] = await Promise.all([getAffiliateProgram(), getSiteData()]);

  const rate = program ? program.rateBps / 100 : null;
  const money = (minor: number) => `${format.number(minor / 100, { maximumFractionDigits: 0 })} ${t("currency")}`;
  const commission = (minor: number) => (program ? Math.floor((minor * program.rateBps) / 10_000) : 0);
  const plans = (site?.plans ?? []).filter((plan) => plan.prices.monthly > 0);

  const stats = program
    ? [
        { value: `${format.number(rate!)}٪`, label: t("stats.rate") },
        { value: t("stats.daysValue", { days: program.holdDays }), label: t("stats.hold") },
        { value: money(program.minPayoutMinor), label: t("stats.min") },
        { value: t("stats.daysValue", { days: program.cookieDays }), label: t("stats.cookie") },
      ]
    : [];

  return (
    <>
      <Navbar locale={locale} page="affiliate" />
      <main>
        <section className="sec price-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="eyebrow">{t("eyebrow")}</span>
            <h1 className="h2">
              {rate !== null
                ? t.rich("title", { rate: format.number(rate), hl: (chunks) => <span className="hl">{chunks}</span> })
                : t("titleFallback")}
            </h1>
            <p className="lead">{t("lead")}</p>
            <div className="aff-cta">
              {program?.enabled === false ? (
                <p className="price-note muted">{t("closed")}</p>
              ) : (
                <Button href={LINKS.affiliate}>
                  {t("join")}
                  <ArrowForward />
                </Button>
              )}
              <Button href={affiliateTermsHref(locale)} variant="outline">
                {t("readTerms")}
              </Button>
            </div>

            {stats.length > 0 && (
              <dl className="aff-stats rv">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        <section className="sec sec-sunken">
          <div className="wrap">
            <div className="rv sec-head-center">
              <span className="eyebrow">{t("steps.eyebrow")}</span>
              <h2 className="h2">{t("steps.title")}</h2>
            </div>
            <ol className="steps">
              <span className="line" aria-hidden="true" />
              {([1, 2, 3] as const).map((step) => (
                <li className={`step rv rv-s rv-d${step - 1}`} key={step}>
                  <span className="n" aria-hidden="true">
                    0{step}
                  </span>
                  <h3>{t(`steps.s${step}Title`)}</h3>
                  <p>
                    {t(`steps.s${step}Text`, {
                      days: program?.cookieDays ?? 30,
                      rate: format.number(rate ?? 15),
                      hold: program?.holdDays ?? 14,
                    })}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {program && plans.length > 0 && (
          <section className="sec">
            <div className="wrap">
              <div className="rv sec-head-center">
                <span className="eyebrow">{t("earn.eyebrow")}</span>
                <h2 className="h2">{t("earn.title")}</h2>
                <p className="lead">{t("earn.lead", { rate: format.number(rate!) })}</p>
              </div>
              <ul className="aff-earn">
                {plans.map((plan) => (
                  <li key={plan.key} className="card rv rv-s">
                    <p className="aff-earn-name">{pick(plan.name, locale)}</p>
                    <dl>
                      <div>
                        <dt>{t("earn.monthly", { price: money(plan.prices.monthly) })}</dt>
                        <dd>{money(commission(plan.prices.monthly))}</dd>
                      </div>
                      <div>
                        <dt>{t("earn.yearly", { price: money(plan.prices.yearly) })}</dt>
                        <dd>{money(commission(plan.prices.yearly))}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
              <p className="aff-note muted">{t("earn.note")}</p>
            </div>
          </section>
        )}

        <section className="sec sec-sunken">
          <div className="wrap">
            <div className="rv sec-head-center">
              <span className="eyebrow">{t("rules.eyebrow")}</span>
              <h2 className="h2">{t("rules.title")}</h2>
            </div>
            <ul className="aff-rules">
              {RULES.map((rule) => (
                <li key={rule.key} className="card rv rv-s">
                  <rule.icon className="aff-rule-icon" aria-hidden="true" />
                  <h3>{t(`rules.${rule.key}Title`)}</h3>
                  <p>
                    {t(`rules.${rule.key}Text`, {
                      hold: program?.holdDays ?? 14,
                      min: program ? money(program.minPayoutMinor) : "",
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="aur final rv">
          <Aurora grid veil="linear-gradient(to bottom,rgb(6 18 43/35%),rgb(6 18 43/75%))" />
          <h2>
            {t("final.title")}
            <span className="dot" aria-hidden="true" />
          </h2>
          <p>{t("final.text")}</p>
          <div className="final-cta aff-cta">
            <Button href={LINKS.affiliate} variant="white">
              {t("join")}
              <ArrowForward />
            </Button>
            <Button href={affiliateTermsHref(locale)} variant="glass">
              {t("readTerms")}
            </Button>
          </div>
        </section>
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
