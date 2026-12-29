import { IconCheck, IconX } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { startHref } from "@/config/links";
import type { Locale } from "@/i18n/routing";
import { type Plan, type PlanEntitlement, pick, planLabel } from "@/lib/site-api";
import { UNLIMITED } from "@academyos/constants";

export async function PlanCompare({ plans, locale }: { plans: Plan[]; locale: Locale }) {
  const t = await getTranslations("pricingPage.compare");
  const p = await getTranslations("pricing");
  const rows = plans[0]?.entitlements ?? [];
  if (!rows.length) return null;

  const groups = [...new Set(rows.map((row) => row.group))];
  const number = (value: number) => value.toLocaleString("en-US");

  const cell = (row: PlanEntitlement | undefined) => {
    const open = row?.kind === "FEATURE" ? row.enabled : Boolean(row?.limit);
    if (!row || !open) {
      return (
        <span className="pcmp-no" role="img" aria-label={t("excluded")}>
          <IconX className="i" aria-hidden="true" />
        </span>
      );
    }
    if (row.kind === "FEATURE") {
      return (
        <span className="pcmp-yes" role="img" aria-label={t("included")}>
          <IconCheck className="i" aria-hidden="true" />
        </span>
      );
    }
    if (row.limit === UNLIMITED) return t("unlimited");
    return row.unit === "mb" ? `${number(Math.round(((row.limit ?? 0) / 1024) * 10) / 10)} GB` : number(row.limit ?? 0);
  };

  return (
    <section className="sec sec-sunken" id="plan-compare">
      <div className="wrap">
        <div className="rv sec-head-center">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
          <p className="lead">{t("lead")}</p>
        </div>

        <div className="pcmp-scroll rv">
          <table className="pcmp">
            <thead>
              <tr>
                <th scope="col">{t("features")}</th>
                {plans.map((plan) => (
                  <th scope="col" key={plan.key}>
                    <div className={plan.recommended ? "pcmp-plan pick" : "pcmp-plan"}>
                      <strong>{planLabel(plan.name)}</strong>
                      <span>
                        <b className="num">{number(Math.round(plan.prices.monthly / 100))}</b> {p("currency")} / {p("per.monthly")}
                      </span>
                      <a className={plan.recommended ? "btn btn-sm btn-c" : "btn btn-sm btn-p"} href={startHref(`pricing.compare-${plan.key}`)}>
                        {t("start")}
                      </a>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group}>
                <tr className="pcmp-group">
                  <th scope="colgroup" colSpan={plans.length + 1}>
                    {pick(rows.find((row) => row.group === group)?.groupLabel, locale)}
                  </th>
                </tr>
                {rows
                  .filter((row) => row.group === group)
                  .map((row) => (
                    <tr key={row.key}>
                      <th scope="row">{pick(row.label, locale)}</th>
                      {plans.map((plan) => (
                        <td key={plan.key}>{cell(plan.entitlements.find((entry) => entry.key === row.key))}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            ))}
          </table>
        </div>
      </div>
    </section>
  );
}
