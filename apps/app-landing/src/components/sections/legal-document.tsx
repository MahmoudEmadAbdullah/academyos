import type { Metadata } from "next";
import { IconAffiliate, IconCalendarEvent, IconFileText, IconMessageCircle, IconShieldLock } from "@easy-edu/icons";
import { getFormatter, getTranslations } from "next-intl/server";

import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { LegalBody } from "@/components/sections/legal-body";
import { LegalToc } from "@/components/sections/legal-toc";
import { Navbar } from "@/components/sections/navbar";
import { Reveal } from "@/components/ui/reveal";
import { contactHref } from "@/config/links";
import { type Locale, routing } from "@/i18n/routing";
import { getLegalPage, LEGAL_PATHS, type LegalPageKey, pick } from "@/lib/site-api";

const PILL_ICON = { privacy: IconShieldLock, terms: IconFileText, affiliate: IconAffiliate } satisfies Record<LegalPageKey, unknown>;

export async function legalMetadata(pageKey: LegalPageKey, locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "legal" });
  const page = await getLegalPage(pageKey);
  return {
    title: `${page ? pick(page.title, locale) : t(`fallback.${pageKey}`)} — ${t("brand")}`,
    description: page ? pick(page.lead, locale) : undefined,
    alternates: {
      canonical: `/${locale}/${LEGAL_PATHS[pageKey]}`,
      languages: Object.fromEntries(routing.locales.map((option) => [option, `/${option}/${LEGAL_PATHS[pageKey]}`])),
    },
  };
}

export async function LegalDocument({ pageKey, locale }: { pageKey: LegalPageKey; locale: Locale }) {
  const t = await getTranslations("legal");
  const format = await getFormatter();
  const page = await getLegalPage(pageKey);
  const Pill = PILL_ICON[pageKey];
  const fallback = t(`fallback.${pageKey}`);

  const sections = (page?.sections ?? []).map((section, index) => ({
    id: `s-${index + 1}`,
    title: pick(section.title, locale),
    body: pick(section.body, locale),
  }));

  return (
    <>
      <Navbar locale={locale} page={LEGAL_PATHS[pageKey]} />
      <main>
        <section className="sec lg-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="lg-pill">
              <Pill className="i" aria-hidden="true" />
              {page ? pick(page.title, locale) : fallback}
            </span>
            <h1 className="h2">{page ? pick(page.headline, locale) : fallback}</h1>
            {page && <p className="lead">{pick(page.lead, locale)}</p>}
            {page && (
              <p className="lg-updated">
                <IconCalendarEvent className="i" aria-hidden="true" />
                {t("updated", { date: format.dateTime(new Date(page.updatedAt), { dateStyle: "long" }) })}
              </p>
            )}
          </div>
        </section>

        <section className="lg-sec">
          {page ? (
            <div className="wrap lg-grid">
              <aside className="lg-aside">
                <div className="lg-aside-in">
                  <LegalToc items={sections.map(({ id, title }) => ({ id, title }))} label={t("toc")} />
                  <div className="lg-help">
                    <IconMessageCircle className="lg-help-icon" aria-hidden="true" />
                    <p className="lg-help-t">{t("helpTitle")}</p>
                    <p className="lg-help-d">{t("helpText")}</p>
                    <a className="btn btn-o btn-sm" href={contactHref(locale)}>
                      {t("helpCta")}
                    </a>
                  </div>
                </div>
              </aside>

              <article className="lg-doc">
                <details className="lg-toc-m">
                  <summary>{t("toc")}</summary>
                  <ol>
                    {sections.map((section, index) => (
                      <li key={section.id}>
                        <a href={`#${section.id}`}>
                          <span className="num">{String(index + 1).padStart(2, "0")}</span>
                          {section.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>

                {sections.map((section, index) => (
                  <section key={section.id} id={section.id} className="lg-s" aria-labelledby={`${section.id}-h`}>
                    <h2 id={`${section.id}-h`}>
                      <span className="lg-s-n num">{String(index + 1).padStart(2, "0")}</span>
                      {section.title}
                    </h2>
                    <div className="lg-body">
                      <LegalBody text={section.body} />
                    </div>
                  </section>
                ))}

                <a href="#top" className="lg-top">
                  {t("backToTop")}
                </a>
              </article>
            </div>
          ) : (
            <p className="wrap lg-empty">{t("unavailable")}</p>
          )}
        </section>

        <FinalCta />
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
