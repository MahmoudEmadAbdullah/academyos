import { getTranslations } from "next-intl/server";

import { ArrowForward } from "@/components/ui/icons";
import type { Locale } from "@/i18n/routing";
import { getSiteData } from "@/lib/site-api";

import { PlanCards, type PlanCardLabels } from "./plan-cards";

export async function planCardLabels(): Promise<PlanCardLabels> {
  const t = await getTranslations("pricing");
  return {
    periodAria: t("billingAria"),
    period: { monthly: t("monthly"), quarterly: t("quarterly"), yearly: t("yearly") },
    per: { monthly: t("per.monthly"), quarterly: t("per.quarterly"), yearly: t("per.yearly") },
    save: t.raw("save") as string,
    perMonth: t.raw("perMonth") as string,
    currency: t("currency"),
    star: t("star"),
    cta: t("subscribe"),
  };
}

export async function Pricing({ locale }: { locale: Locale }) {
  const t = await getTranslations("pricing");
  const data = await getSiteData();

  return (
    <section className="sec sec-sunken" id="pricing">
      <div className="wrap">
        <div className="rv sec-head-center">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
        </div>

        {data?.plans.length ? (
          <div className="sec-head-center">
            <PlanCards plans={data.plans} locale={locale} startCta="home.plan" labels={await planCardLabels()} />
          </div>
        ) : (
          <p className="price-note muted">{t("unavailable")}</p>
        )}

        <p className="price-more rv">
          {t("undecided")}{" "}
          <a href={`/${locale}/pricing`}>
            {t("compareLink")}
            <ArrowForward />
          </a>
        </p>
        {!!data && <p className="price-note muted">{t("footnote", { days: data.trialDays })}</p>}
      </div>
    </section>
  );
}
