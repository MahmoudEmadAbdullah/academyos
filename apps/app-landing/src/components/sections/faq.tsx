import { getTranslations } from "next-intl/server";

import { contactHref } from "@/config/links";
import type { Locale } from "@/i18n/routing";
import { type FaqPage, getSiteData, pick } from "@/lib/site-api";

import { FaqTabs } from "./faq-tabs";

export async function Faq({ locale, page }: { locale: Locale; page: FaqPage }) {
  const t = await getTranslations("faq");
  const data = await getSiteData();

  const tabs = (data?.faq ?? [])
    .filter((category) => category.pages.includes(page))
    .map((category) => ({
      key: category.key,
      title: pick(category.title, locale),
      items: category.items.map((item) => ({
        key: item.key,
        question: pick(item.question, locale),
        answer: pick(item.answer, locale),
      })),
    }));

  return (
    <section className="sec" id="faq">
      <div className="wrap">
        <div className="rv sec-head-center">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
          <p className="lead">
            {t("lead")}{" "}
            <a href={contactHref(locale)} className="faq-contact">
              {t("contact")}
            </a>
          </p>
        </div>

        <FaqTabs tabs={tabs} tabsAria={t("tabsAria")} />
      </div>
    </section>
  );
}
