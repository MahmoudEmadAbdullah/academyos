import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Faq } from "@/components/sections/faq";
import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { Navbar } from "@/components/sections/navbar";
import { PlanCards } from "@/components/sections/plan-cards";
import { PlanCompare } from "@/components/sections/plan-compare";
import { planCardLabels } from "@/components/sections/pricing";
import { Aurora } from "@/components/ui/aurora";
import { Reveal } from "@/components/ui/reveal";
import { type Locale, routing } from "@/i18n/routing";
import { getSiteData } from "@/lib/site-api";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricingPage" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/pricing`,
      languages: Object.fromEntries(routing.locales.map((option) => [option, `/${option}/pricing`])),
    },
  };
}

export default async function PricingPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("pricingPage");
  const p = await getTranslations("pricing");
  const data = await getSiteData();

  return (
    <>
      <Navbar locale={locale} page="pricing" />
      <main>
        <section className="sec price-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="eyebrow">{p("eyebrow")}</span>
            <h1 className="h2">
              {t.rich("title", { brand: (chunks) => <span className="hl">{chunks}</span> })}
            </h1>
            <p className="lead">{t("lead", { days: data?.trialDays ?? 7 })}</p>

            {data?.plans.length ? (
              <PlanCards plans={data.plans} locale={locale} startCta="pricing.plan" labels={await planCardLabels()} />
            ) : (
              <p className="price-note muted">{p("unavailable")}</p>
            )}
          </div>
        </section>

        <section className="aur price-banner rv">
          <Aurora grid veil="linear-gradient(to bottom,rgb(6 18 43/35%),rgb(6 18 43/75%))" />
          <div>
            <span className="price-banner-tag">{t("banner.tag")}</span>
            <h2>{t("banner.title")}</h2>
            <p>{t("banner.text")}</p>
          </div>
        </section>

        {!!data?.plans.length && <PlanCompare plans={data.plans} locale={locale} />}
        <Faq locale={locale} page="pricing" />
        <FinalCta />
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
