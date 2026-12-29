import { getTranslations } from "next-intl/server";

import { Aurora } from "@/components/ui/aurora";
import { Button } from "@/components/ui/button";
import { ArrowForward } from "@/components/ui/icons";
import { startHref } from "@/config/links";

export async function FinalCta() {
  const t = await getTranslations("final");

  return (
    <section className="aur final rv" id="start">
      <Aurora grid veil="linear-gradient(to bottom,rgb(6 18 43/35%),rgb(6 18 43/75%))" />
      <svg className="bigmark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path pathLength={1} d="M12 50 29.5 17Q32 12.5 34.5 17L52 50" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <h2>
        {t("title")}
        <span className="dot" aria-hidden="true" />
      </h2>
      <p>{t("text")}</p>
      <div className="final-cta">
        <Button href={startHref("home.final")} variant="white">
          {t("cta")}
          <ArrowForward />
        </Button>
      </div>
    </section>
  );
}
