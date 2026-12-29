import type { Metadata } from "next";
import { IconBook, IconMessageCircle } from "@easy-edu/icons";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { LegalBody } from "@/components/sections/legal-body";
import { LegalToc } from "@/components/sections/legal-toc";
import { Navbar } from "@/components/sections/navbar";
import { Reveal } from "@/components/ui/reveal";
import { contactHref } from "@/config/links";
import { type Locale, routing } from "@/i18n/routing";

import { ZOOM_DOC } from "./content";

const PATH = "docs/zoom";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const doc = ZOOM_DOC[locale];
  return {
    title: `${doc.headline} — AcademyOS`,
    description: doc.lead,
    alternates: {
      canonical: `/${locale}/${PATH}`,
      languages: Object.fromEntries(routing.locales.map((option) => [option, `/${option}/${PATH}`])),
    },
  };
}

export default async function ZoomDocsPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const doc = ZOOM_DOC[locale];
  const sections = doc.sections.map((section, index) => ({ id: `s-${index + 1}`, ...section }));

  return (
    <>
      <Navbar locale={locale} page={PATH} />
      <main>
        <section className="sec lg-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="lg-pill">
              <IconBook className="i" aria-hidden="true" />
              {doc.title}
            </span>
            <h1 className="h2">{doc.headline}</h1>
            <p className="lead">{doc.lead}</p>
          </div>
        </section>

        <section className="lg-sec">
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
        </section>

        <FinalCta />
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
