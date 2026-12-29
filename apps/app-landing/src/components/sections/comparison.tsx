import { getTranslations } from "next-intl/server";

import { LogoMark } from "@/components/brand/logo";
import { Check } from "@/components/ui/icons";

export async function Comparison() {
  const t = await getTranslations("compare");

  return (
    <section className="sec">
      <div className="wrap">
        <div className="rv">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
        </div>

        <div className="cmp-scroll rv rv-s" tabIndex={0} role="region" aria-label={t("aria")}>
          <table className="cmp">
            <thead>
              <tr>
                <th scope="col" className="hd">
                  <span className="sr-only">{t("criterion")}</span>
                </th>
                <th scope="col" className="hd">
                  {t("shared")}
                </th>
                <th scope="col" className="hd">
                  {t("scratch")}
                </th>
                <th scope="col" className="hd us">
                  <LogoMark className="size-[22px] text-current" />
                  {t("us")}
                </th>
              </tr>
            </thead>
            <tbody>
              {([1, 2, 3, 4, 5] as const).map((row) => (
                <tr key={row}>
                  <th scope="row" className="rl">
                    {t(`r${row}`)}
                  </th>
                  <td>{t(`r${row}a`)}</td>
                  <td>{t(`r${row}b`)}</td>
                  <td className="us">
                    <Check className="y" />
                    {t(`r${row}us`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
