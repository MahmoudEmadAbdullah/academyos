import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { ArrowForward } from "@/components/ui/icons";
import { startHref } from "@/config/links";

import { BuilderPlayground } from "./builder-playground";

export async function BuilderDemo() {
  const t = await getTranslations("builder");

  return (
    <section className="sec bld-sec" id="builder">
      <div className="wrap">
        <div className="bld-head rv rv-s">
          <div>
            <span className="eyebrow">{t("eyebrow")}</span>
            <h2 className="h2">{t("title")}</h2>
            <p className="lead">{t("lead")}</p>
          </div>
          <Button href={startHref("home.builder")} variant="outline">
            {t("cta")}
            <ArrowForward />
          </Button>
        </div>

        <BuilderPlayground
          labels={{
            page: t("page"),
            publish: t("publish"),
            components: t("components"),
            header: t("header"),
            footer: t("footer"),
            color: t("color"),
            tip: t("tip"),
            previewAria: t("previewAria"),
            sections: {
              hero: t("sections.hero"),
              courses: t("sections.courses"),
              teacher: t("sections.teacher"),
              faq: t("sections.faq"),
            },
            moveUp: {
              hero: t("moveUp", { name: t("sections.hero") }),
              courses: t("moveUp", { name: t("sections.courses") }),
              teacher: t("moveUp", { name: t("sections.teacher") }),
              faq: t("moveUp", { name: t("sections.faq") }),
            },
            moveDown: {
              hero: t("moveDown", { name: t("sections.hero") }),
              courses: t("moveDown", { name: t("sections.courses") }),
              teacher: t("moveDown", { name: t("sections.teacher") }),
              faq: t("moveDown", { name: t("sections.faq") }),
            },
            accents: [t("accents.blue"), t("accents.green"), t("accents.orange"), t("accents.navy")],
            preview: {
              logoLetter: t("preview.logoLetter"),
              academy: t("preview.academy"),
              navCourses: t("preview.navCourses"),
              navAbout: t("preview.navAbout"),
              enroll: t("preview.enroll"),
              heroTitle: t("preview.heroTitle"),
              heroText: t("preview.heroText"),
              start: t("preview.start"),
              latest: t("preview.latest"),
              courses: [t("preview.course1"), t("preview.course2"), t("preview.course3")],
              teacherName: t("preview.teacherName"),
              teacherBio: t("preview.teacherBio"),
              faqTitle: t("preview.faqTitle"),
              faqs: [t("preview.faq1"), t("preview.faq2")],
            },
          }}
        />
      </div>
    </section>
  );
}
