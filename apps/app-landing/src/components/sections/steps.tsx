import { getTranslations } from "next-intl/server";

export async function Steps() {
  const t = await getTranslations("steps");

  return (
    <section className="sec sec-sunken">
      <div className="wrap">
        <div className="rv sec-head-center">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
        </div>
        <ol className="steps">
          <span className="line" aria-hidden="true" />
          {([1, 2, 3] as const).map((step) => (
            <li className={`step rv rv-s rv-d${step - 1}`} key={step}>
              <span className="n" aria-hidden="true">
                0{step}
              </span>
              <h3>{t(`s${step}Title`)}</h3>
              <p>{t(`s${step}Text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
