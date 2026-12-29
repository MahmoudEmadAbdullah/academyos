import type { ReactNode } from "react";
import {
  IconFileSpreadsheet,
  IconFileText,
  IconFlame,
  IconMail,
  IconPhone,
  IconPlayerPlay,
  IconSparkles,
  IconVideo,
} from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";
import { cn } from "cn";

import { AtlasMark } from "@/components/brand/atlas-mark";
import { Aurora } from "@/components/ui/aurora";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Check } from "@/components/ui/icons";
import { rich } from "@/lib/rich";

const WATCH = [100, 97, 95, 93, 91, 90, 88, 86, 85, 83, 62, 60, 59, 58, 57, 56, 55, 54, 52, 50];
const DROP_AT = 10;

function Row({
  alt = false,
  k,
  title,
  text,
  items,
  shotClassName,
  children,
}: {
  alt?: boolean;
  k: string;
  title: string;
  text: string;
  items: string[];
  shotClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("frow", alt && "alt")}>
      <div className={cn("ftext rv", alt ? "rv-e" : "rv-s")}>
        <span className="k">{k}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <ul>
          {items.map((item) => (
            <li key={item}>
              <Check />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <div className={cn("shot rv rv-d1", alt ? "rv-s" : "rv-e", shotClassName)} aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export async function FeatureRows() {
  const t = await getTranslations("features");

  const copy = (key: "courses" | "exams" | "practice" | "atlas" | "analytics" | "team") => ({
    k: t(`${key}.k`),
    title: t(`${key}.title`),
    text: t(`${key}.text`),
    items: [t(`${key}.li1`), t(`${key}.li2`)],
  });

  return (
    <section className="sec sec-features" aria-label={t("aria")}>
      <div className="wrap">
        <Row {...copy("courses")}>
          <Card>
            <div className="card-h">
              <IconVideo className="i" style={{ width: 20, height: 20, color: "var(--icon)" }} />
              <b>{t("courses.lesson")}</b>
              <Badge className="r">{t("courses.viewers")}</Badge>
            </div>
            <div className="wmap">
              {WATCH.map((height, index) => (
                <i key={index} className={index === DROP_AT ? "lo" : undefined} style={{ height: `${height}%` }} />
              ))}
              <span className="flag" style={{ insetInlineStart: "46%" }}>
                {t.rich("courses.flag", rich)}
              </span>
            </div>
            <div className="axis num" dir="ltr">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
            <div className="lesson-types">
              <span className="chip">
                <IconPlayerPlay className="i" />
                {t("courses.video")}
              </span>
              <span className="chip">
                <IconFileText className="i" />
                {t("courses.pdf")}
              </span>
              <span className="chip">{t("courses.quiz")}</span>
            </div>
          </Card>
        </Row>

        <Row alt {...copy("exams")}>
          <Card>
            <div className="imp">
              <span className="xl">
                <IconFileSpreadsheet className="i" />
              </span>
              <span style={{ flex: 1 }}>
                <b className="num" style={{ fontWeight: 500 }}>
                  physics-bank.xlsx
                </b>{" "}
                · {t("exams.count")}
                <div className="prog">
                  <i />
                </div>
              </span>
              <Badge tone="success" dot>
                {t("exams.imported")}
              </Badge>
            </div>
            <div className="models">
              <span className="on">{t("exams.formA")}</span>
              <span>{t("exams.formB")}</span>
              <span>{t("exams.formC")}</span>
            </div>
          </Card>
          <Card className="ai">
            <div className="card-h">
              <IconSparkles className="i" style={{ width: 18, height: 18, color: "var(--coral)" }} />
              <b>{t("exams.essay")}</b>
              <Badge tone="warning" dot className="r">
                {t("exams.awaiting")}
              </Badge>
            </div>
            <div className="ans">{t.rich("exams.answer", rich)}</div>
            <div className="sc">
              <span className="num">
                7<span style={{ fontSize: 15, opacity: 0.6 }}>/10</span>
              </span>
              <small className="muted">{t("exams.note")}</small>
              <span className="btns">
                <span className="mini-b2">{t("exams.edit")}</span>
                <span className="mini-b2 p">{t("exams.approve")}</span>
              </span>
            </div>
          </Card>
        </Row>

        <Row {...copy("practice")}>
          <Card className="prac">
            <div className="prac-head">
              <span className="pring">
                <svg viewBox="0 0 36 36">
                  <circle className="bgc" cx="18" cy="18" r="15.9" pathLength={100} />
                  <circle className="fgc" cx="18" cy="18" r="15.9" pathLength={100} />
                </svg>
                <span className="num">3/8</span>
              </span>
              <span>
                <b>{t("practice.today")}</b>
                <br />
                <Badge tone="coral">{t("practice.focus")}</Badge>
              </span>
            </div>
            <div className="q">{t.rich("practice.question", rich)}</div>
            <div className="opts">
              <div className="opt">
                {t("practice.optA")}
                <span className="num">2.5 V</span>
              </div>
              <div className="opt ok">
                <Check />
                {t("practice.optB")}
                <span className="num">10 V</span>
              </div>
              <div className="opt">
                {t("practice.optC")}
                <span className="num">7 V</span>
              </div>
            </div>
            <div className="str">
              <span className="fl">
                <IconFlame className="i" />
              </span>
              <span>
                <b>{t("practice.streak")}</b>
                <br />
                {t("practice.streakNote")}
              </span>
              <span className="days">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i className="e" />
              </span>
            </div>
          </Card>
        </Row>

        <Row alt shotClassName="shot-atlas" {...copy("atlas")}>
          <div className="atlas aur">
            <Aurora />
            <div className="at-h">
              <AtlasMark live className="size-11" />
              <span>
                {t("atlas.name")}
                <small>{t("atlas.knows")}</small>
              </span>
            </div>
            <div className="bub me">{t("atlas.ask")}</div>
            <div className="bub at">{t.rich("atlas.reply", rich)}</div>
            <div className="act-card">
              <div className="row">
                <IconMail className="i" />
                <b>{t.rich("atlas.action", rich)}</b>
              </div>
              <div className="btns">
                <span className="go">{t("atlas.confirm")}</span>
                <span className="no">{t("atlas.cancel")}</span>
              </div>
            </div>
            <span className="typing">
              <i />
              <i />
              <i />
            </span>
          </div>
        </Row>

        <Row {...copy("analytics")}>
          <div className="kpis">
            <div className="kp">
              <small>{t("analytics.visits")}</small>
              <span className="num">12,480</span>
              <span className="d num">+9%</span>
            </div>
            <div className="kp">
              <small>{t("analytics.conversion")}</small>
              <span className="num">3.6%</span>
              <span className="d num">+0.4</span>
            </div>
            <div className="kp">
              <small>{t("analytics.revenue")}</small>
              <span className="num">48,900</span>
              <span className="d num">+18%</span>
            </div>
          </div>
          <Card className="week">
            <div className="t">
              <IconSparkles className="i" />
              {t("analytics.weekTitle")}
            </div>
            <ol>
              <li>{t.rich("analytics.insight1", rich)}</li>
              <li>{t.rich("analytics.insight2", rich)}</li>
              <li>{t.rich("analytics.insight3", rich)}</li>
            </ol>
            <div className="stage-bar">
              <span>{t("analytics.stage")}</span>
              <i className="f" />
              <i className="f" />
              <i />
              <i />
            </div>
          </Card>
        </Row>

        <Row alt {...copy("team")}>
          <Card>
            <div className="role">
              <span className="av" style={{ background: "var(--soft)", color: "var(--soft-ink)" }}>
                {t("team.m1Letter")}
              </span>
              <span>
                {t("team.m1Name")}
                <small>{t("team.m1Role")}</small>
              </span>
              <Badge>{t("team.m1Badge")}</Badge>
            </div>
            <div className="role">
              <span className="av" style={{ background: "var(--coral-soft)", color: "var(--coral-ink)" }}>
                {t("team.m2Letter")}
              </span>
              <span>
                {t("team.m2Name")}
                <small>{t("team.m2Role")}</small>
              </span>
              <Badge tone="success" dot>
                {t("team.m2Badge")}
              </Badge>
            </div>
            <div className="role">
              <span className="av" style={{ background: "var(--success-soft)", color: "var(--success)" }}>
                {t("team.m3Letter")}
              </span>
              <span>
                {t("team.m3Name")}
                <small>{t("team.m3Role")}</small>
              </span>
              <Badge tone="warning" dot>
                {t("team.m3Badge")}
              </Badge>
            </div>
            <div className="invite">
              <span className="fld">
                <IconPhone className="i" />
                <span className="num" dir="ltr">
                  010 •••• 4821
                </span>
              </span>
              <span className="seg">
                <span>{t("team.email")}</span>
                <span className="on">{t("team.phone")}</span>
              </span>
              <span className="mini-b2 p">{t("team.invite")}</span>
            </div>
          </Card>
        </Row>
      </div>
    </section>
  );
}
