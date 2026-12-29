import { IconBell, IconDiscount, IconFingerprint, IconMail, IconPlayerPlay, IconReceipt, IconWorld } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { Check } from "@/components/ui/icons";
import { rich } from "@/lib/rich";

export async function Bento() {
  const t = await getTranslations("bento");

  return (
    <section className="sec" id="features">
      <div className="wrap">
        <div className="rv">
          <span className="eyebrow">{t("eyebrow")}</span>
          <h2 className="h2">{t("title")}</h2>
          <p className="lead">{t("lead")}</p>
        </div>

        <div className="bento">
          <article className="bx b7 rv rv-s">
            <h3>{t("brand.title")}</h3>
            <p>{t("brand.text")}</p>
            <div className="vis" aria-hidden="true">
              <div className="domain" dir="ltr">
                <IconWorld className="i" style={{ color: "var(--icon)" }} />
                <span className="typed num">alnour-academy.com</span>
                <span className="ok" dir="auto">
                  <Check />
                  {t("brand.linked")}
                </span>
              </div>
              <div className="mini">
                <div className="mini-h">
                  <i />
                  {t("brand.academy")}
                </div>
                <div className="mini-b">
                  <div>
                    <div className="bar" style={{ width: "90%", height: 14, background: "#C9D2DE" }} />
                    <div className="bar" style={{ width: "70%", marginTop: 8 }} />
                    <div className="bar" style={{ width: "55%", marginTop: 8 }} />
                    <div className="mini-btn" />
                  </div>
                  <div className="mini-art" />
                </div>
              </div>
            </div>
          </article>

          <article className="bx b5 rv rv-e rv-d1">
            <h3>{t("protect.title")}</h3>
            <p>{t("protect.text")}</p>
            <div className="vis" aria-hidden="true">
              <div className="player">
                <div className="slide">
                  <span className="eq">V = I × R</span>
                  <span className="eq">P = V²/R</span>
                  <span className="eq" style={{ color: "#F87A60" }}>
                    I = 2.4 A
                  </span>
                </div>
                <span className="wm">ID 48213 · 01•••••789</span>
                <div className="ctl">
                  <IconPlayerPlay className="i" />
                  <span className="track" />
                  <span className="num" style={{ fontSize: 11 }}>
                    12:40
                  </span>
                </div>
              </div>
              <div className="trace">
                <span className="st">
                  <IconFingerprint className="i" />
                  {t("protect.leak")}
                </span>
                <span className="ar rtl:-scale-x-100">→</span>
                <span className="st hit">{t.rich("protect.account", rich)}</span>
              </div>
            </div>
          </article>

          <article className="bx b5 rv rv-s">
            <h3>{t("sell.title")}</h3>
            <p>{t("sell.text")}</p>
            <div className="vis" aria-hidden="true">
              <div className="coupon">
                <IconDiscount className="i" style={{ width: 24, height: 24 }} />
                <span>
                  <span className="code">SATURDAY20</span>
                  <br />
                  <small style={{ opacity: 0.8 }}>{t("sell.couponNote")}</small>
                </span>
                <span className="off">{t("sell.off")}</span>
              </div>
              <div className="review">
                <span className="rc">
                  <IconReceipt className="i" />
                </span>
                <span>
                  <b style={{ fontWeight: 500 }}>
                    {t("sell.receipt")} · <span className="num">600 EGP</span>
                  </b>
                  <br />
                  <small className="muted">{t("sell.receiptMeta")}</small>
                </span>
                <span className="ap">
                  <Check />
                  {t("sell.approve")}
                </span>
              </div>
            </div>
          </article>

          <article className="bx b7 rv rv-e rv-d1">
            <h3>{t("retain.title")}</h3>
            <p>{t("retain.text")}</p>
            <div className="vis" aria-hidden="true">
              <div className="stu">
                <div className="st-row">
                  <span className="av" style={{ background: "var(--soft)", color: "var(--soft-ink)" }}>
                    {t("retain.s1Letter")}
                  </span>
                  <span>
                    {t("retain.s1Name")}
                    <small>{t("retain.s1Note")}</small>
                  </span>
                  <span className="act">
                    <IconMail className="i" />
                    {t("retain.s1Action")}
                  </span>
                </div>
                <div className="st-row">
                  <span className="av" style={{ background: "var(--coral-soft)", color: "var(--coral-ink)" }}>
                    {t("retain.s2Letter")}
                  </span>
                  <span>
                    {t("retain.s2Name")}
                    <small>{t("retain.s2Note")}</small>
                  </span>
                  <span className="act">
                    <IconBell className="i" />
                    {t("retain.s2Action")}
                  </span>
                </div>
                <div className="st-row">
                  <span className="av" style={{ background: "var(--success-soft)", color: "var(--success)" }}>
                    {t("retain.s3Letter")}
                  </span>
                  <span>
                    {t("retain.s3Name")}
                    <small>{t("retain.s3Note")}</small>
                  </span>
                  <span className="streak" style={{ marginInlineStart: "auto" }}>
                    <i className="f" />
                    <i className="f" />
                    <i className="f" />
                    <i className="f" />
                    <i className="f" />
                    <i className="f" />
                    <i className="t" />
                  </span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
