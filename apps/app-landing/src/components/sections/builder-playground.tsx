"use client";

import { useState } from "react";
import { IconArrowDown, IconArrowUp, IconClick, IconLayoutDashboard } from "@easy-edu/icons";
import { cn } from "cn";

import { WidgetCube } from "@/components/brand/widget-cube";

type SectionKey = "hero" | "courses" | "teacher" | "faq";

const PALETTE = [
  { color: "#0568E9", soft: "#E3EEFF" },
  { color: "#1F7A4D", soft: "#E4F2EA" },
  { color: "#B5471A", soft: "#FBE9DF" },
  { color: "#013C8E", soft: "#C4DBFE" },
] as const;

type Labels = {
  page: string;
  publish: string;
  components: string;
  header: string;
  footer: string;
  color: string;
  tip: string;
  previewAria: string;
  sections: Record<SectionKey, string>;
  moveUp: Record<SectionKey, string>;
  moveDown: Record<SectionKey, string>;
  accents: string[];
  preview: {
    logoLetter: string;
    academy: string;
    navCourses: string;
    navAbout: string;
    enroll: string;
    heroTitle: string;
    heroText: string;
    start: string;
    latest: string;
    courses: string[];
    teacherName: string;
    teacherBio: string;
    faqTitle: string;
    faqs: string[];
  };
};

export function BuilderPlayground({ labels }: { labels: Labels }) {
  const [order, setOrder] = useState<SectionKey[]>(["hero", "courses", "teacher", "faq"]);
  const [accent, setAccent] = useState(0);

  const { color, soft } = PALETTE[accent];
  const preview = labels.preview;

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  };

  const blocks: Record<SectionKey, React.ReactNode> = {
    hero: (
      <div className="pv-s pv-hero" style={{ background: soft }}>
        <span className="tg">{labels.sections.hero}</span>
        <div>
          <h4>{preview.heroTitle}</h4>
          <p>{preview.heroText}</p>
          <span className="pv-btn" style={{ background: color }}>
            {preview.start}
          </span>
        </div>
        <div className="pv-art" style={{ background: color }}>
          <svg viewBox="0 0 200 110" width="100%" height="100%" aria-hidden="true">
            <circle cx="150" cy="30" r="46" fill="#fff" opacity=".18" />
            <g transform="translate(90 58)" fill="none" stroke="#fff" strokeWidth="2.5">
              <ellipse rx="44" ry="15" transform="rotate(-24)" />
              <ellipse rx="44" ry="15" transform="rotate(36)" />
            </g>
            <circle cx="90" cy="58" r="8" fill="#fff" />
            <circle cx="126" cy="40" r="5" fill="#F87A60" />
          </svg>
        </div>
      </div>
    ),
    courses: (
      <div className="pv-s">
        <span className="tg">{labels.sections.courses}</span>
        <p className="pv-sh">{preview.latest}</p>
        <div className="pv-cards">
          {[color, soft, "#F87A60"].map((fill, index) => (
            <div className="pv-card" key={preview.courses[index]}>
              <i style={{ background: fill }} />
              <span>{preview.courses[index]}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    teacher: (
      <div className="pv-s">
        <span className="tg">{labels.sections.teacher}</span>
        <div className="pv-t">
          <i style={{ background: soft }} />
          <span>
            <b>{preview.teacherName}</b>
            <br />
            {preview.teacherBio}
          </span>
        </div>
      </div>
    ),
    faq: (
      <div className="pv-s">
        <span className="tg">{labels.sections.faq}</span>
        <p className="pv-sh">{preview.faqTitle}</p>
        <div className="pv-f">
          {preview.faqs.map((question) => (
            <div key={question}>
              {question}
              <span style={{ color }}>+</span>
            </div>
          ))}
        </div>
      </div>
    ),
  };

  return (
    <div className="bld rv rv-e">
      <div className="bld-panel">
        <div className="bld-top">
          <IconLayoutDashboard className="i" style={{ width: 18, height: 18 }} aria-hidden="true" />
          {labels.page}
          <span className="pub">{labels.publish}</span>
        </div>

        <div>
          <span className="bld-lbl" id="bld-tree">
            {labels.components}
          </span>
          <ol className="tree" aria-labelledby="bld-tree">
            <li className="tn fix">
              <WidgetCube />
              {labels.header}
            </li>
            {order.map((key, index) => (
              <li className="tn" key={key}>
                <WidgetCube accent />
                {labels.sections[key]}
                <span className="mv">
                  <button type="button" aria-label={labels.moveUp[key]} disabled={index === 0} onClick={() => move(index, -1)}>
                    <IconArrowUp className="i" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={labels.moveDown[key]}
                    disabled={index === order.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <IconArrowDown className="i" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
            <li className="tn fix">
              <WidgetCube />
              {labels.footer}
            </li>
          </ol>
        </div>

        <div>
          <span className="bld-lbl" id="bld-color">
            {labels.color}
          </span>
          <div className="acc" role="group" aria-labelledby="bld-color">
            {PALETTE.map((option, index) => (
              <button
                key={option.color}
                type="button"
                className={cn(index === accent && "on")}
                style={{ background: option.color }}
                aria-label={labels.accents[index]}
                aria-pressed={index === accent}
                onClick={() => setAccent(index)}
              />
            ))}
          </div>
        </div>

        <div className="bld-tip">
          <IconClick className="i" aria-hidden="true" />
          {labels.tip}
        </div>
      </div>

      <div className="bld-canvas">
        <div className="pv" aria-live="polite" aria-label={labels.previewAria}>
          <div className="pv-h">
            <b>
              <i style={{ background: color }}>{preview.logoLetter}</i>
              {preview.academy}
            </b>
            <span>{preview.navCourses}</span>
            <span>{preview.navAbout}</span>
            <span className="cta" style={{ background: color }}>
              {preview.enroll}
            </span>
          </div>
          {order.map((key) => (
            <div key={key}>{blocks[key]}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
