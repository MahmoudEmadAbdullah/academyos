import {
  IconAward,
  IconPlayerPlay,
  IconReceipt,
  IconUserPlus,
  IconUsers,
} from "@easy-edu/icons";
import { Fragment } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Aurora } from "@/components/ui/aurora";
import { BrowserFrame } from "@/components/ui/browser-frame";
import { Button } from "@/components/ui/button";
import { ArrowForward, Check } from "@/components/ui/icons";
import { TeacherSite } from "@/components/visuals/teacher-site";
import { HERO_PHOTO } from "@/config/hero";
import { startHref } from "@/config/links";

const WRITE_SPAN_S = 1.6;

export async function Hero() {
  const t = await getTranslations("hero");

  const main = t("titleMain").split(" ");
  const soft = t("titleSoft").split(" ");
  const step = Math.min(0.13, WRITE_SPAN_S / (main.length + soft.length));
  const delay = (index: number) => `${(0.3 + index * step).toFixed(2)}s`;

  return (
    <section className="aur hero" id="top">
      <Aurora grid />
      <div className="wrap hero-copy">
        <div className="hero-text">
          <span className="pill">
            {t("pill")} <b>{t("pillBadge")}</b>
          </span>

          <h1
            className="h1"
            aria-label={`${t("titleMain")}. ${t("titleSoft")}`}
          >
            <span aria-hidden="true">
              {main.map((word, index) => (
                <Fragment key={index}>
                  <span className="w">
                    <span style={{ animationDelay: delay(index) }}>{word}</span>
                  </span>
                  {index < main.length - 1 && " "}
                </Fragment>
              ))}
              <span className="w">
                <span style={{ animationDelay: delay(main.length) }}>
                  <span className="dot" />
                </span>
              </span>
              <br />
              <span className="soft">
                {soft.map((word, index) => (
                  <Fragment key={index}>
                    <span className="w">
                      <span
                        style={{
                          animationDelay: delay(main.length + 1 + index),
                        }}
                      >
                        {word}
                      </span>
                    </span>{" "}
                  </Fragment>
                ))}
              </span>
            </span>
          </h1>

          <p className="hero-sub">{t("sub")}</p>

          <div className="hero-cta">
            <Button href={startHref("home.hero")} variant="white">
              {t("ctaPrimary")}
              <ArrowForward />
            </Button>
            <Button href="#builder" variant="glass">
              <IconPlayerPlay className="i" aria-hidden="true" />
              {t("ctaSecondary")}
            </Button>
          </div>

          <ul className="hero-note">
            {(["note1", "note2", "note3"] as const).map((key) => (
              <li key={key}>
                <Check />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>

        <div className={HERO_PHOTO ? "stage has-photo" : "stage"}>
          {HERO_PHOTO ? (
            <Image
              className="hero-photo"
              src={HERO_PHOTO.src}
              width={HERO_PHOTO.width}
              height={HERO_PHOTO.height}
              alt=""
              priority
            />
          ) : (
            <BrowserFrame url="alnour-academy.com" label={t("site.aria")}>
              <TeacherSite />
            </BrowserFrame>
          )}

          <div className="dash" role="img" aria-label={t("dash.aria")}>
            <div aria-hidden="true">
              <div className="dash-h">
                <span>{t("dash.revenue")}</span>
                <span className="lv">{t("dash.live")}</span>
              </div>
              <div className="kpi">
                <span className="num">48,900</span>
                <span className="num unit">EGP</span>
                <span className="up num">+18%</span>
              </div>
              <svg
                className="spark"
                viewBox="0 0 380 110"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#6DA5FB" stopOpacity=".35" />
                    <stop offset="1" stopColor="#6DA5FB" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  className="ar"
                  d="M0 92 C40 88 60 70 95 74 S150 52 190 58 S250 30 285 36 S345 12 380 8 V110 H0Z"
                />
                <path
                  className="ln"
                  pathLength={1}
                  d="M0 92 C40 88 60 70 95 74 S150 52 190 58 S250 30 285 36 S345 12 380 8"
                />
              </svg>
              <div className="dash-rows">
                <div className="dr">
                  <IconReceipt className="i" />
                  {t("dash.review")}
                  <span className="tag">{t("dash.reviewTag")}</span>
                </div>
                <div className="dr">
                  <IconUsers className="i" />
                  {t("dash.active")}
                  <span className="num">412</span>
                </div>
              </div>
            </div>
          </div>

          <div className="fc fc1" aria-hidden="true">
            <span
              className="ic"
              style={{ background: "#E3EEFF", color: "#0568E9" }}
            >
              <IconUserPlus className="i" />
            </span>
            <span>
              <b>{t("cards.subTitle")}</b>
              <small>{t("cards.subText")}</small>
            </span>
          </div>
          <div className="fc fc2" aria-hidden="true">
            <span
              className="ic"
              style={{ background: "#E4F2EA", color: "#1F7A4D" }}
            >
              <Check />
            </span>
            <span>
              <b>
                {t("cards.paidTitle")} · <span className="num">450 EGP</span>
              </b>
              <small>{t("cards.paidText")}</small>
            </span>
          </div>
          <div className="fc fc3" aria-hidden="true">
            <span
              className="ic"
              style={{ background: "#FFE4DF", color: "#BC442C" }}
            >
              <IconAward className="i" />
            </span>
            <span>
              <b>{t("cards.certTitle")}</b>
              <small>{t("cards.certText")}</small>
            </span>
          </div>
        </div>
      </div>
      <div className="hero-fade" />
    </section>
  );
}
