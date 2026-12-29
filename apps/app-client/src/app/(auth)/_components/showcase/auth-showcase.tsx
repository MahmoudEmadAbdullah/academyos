"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { SlideAcademy } from "./slide-academy";
import { SlideInsights } from "./slide-insights";

const SLIDES = [
  { key: "academy", Art: SlideAcademy },
  { key: "insights", Art: SlideInsights },
] as const;

const INTERVAL_MS = 6000;

export function AuthShowcase() {
  const t = useTranslations("auth.slides");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => setActive((i) => (i + 1) % SLIDES.length), []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(next, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, next]);

  return (
    <div
      className="relative flex flex-1 flex-col justify-center gap-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[336px] w-full xl:[@media(min-height:820px)]:h-[420px] 2xl:[@media(min-height:820px)]:h-[462px]">
        <div className="absolute start-1/2 top-1/2 h-[420px] w-[520px] -translate-y-1/2 scale-[0.8] ltr:-translate-x-1/2 rtl:translate-x-1/2 xl:[@media(min-height:820px)]:scale-100 2xl:[@media(min-height:820px)]:scale-110">
          {SLIDES.map(({ key, Art }, index) => (
            <div
              key={key}
              aria-hidden={index !== active}
              className={cn(
                "absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                index === active
                  ? "opacity-100"
                  : "pointer-events-none translate-y-4 scale-[0.97] opacity-0",
              )}
            >
              <Art />
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto grid w-full max-w-lg text-center">
        {SLIDES.map(({ key }, index) => (
          <div
            key={key}
            aria-hidden={index !== active}
            className={cn(
              "col-start-1 row-start-1 space-y-2.5 transition-[opacity,transform] duration-500 motion-reduce:transition-none",
              index === active ? "opacity-100" : "translate-y-2 opacity-0",
            )}
          >
            <h2 className="text-2xl leading-snug font-bold">
              {t(`${key}.title`)}
            </h2>
            <p className="text-sm leading-7 text-white/75">
              {t(`${key}.subtitle`)}
            </p>
          </div>
        ))}
      </div>

      <div
        className="flex justify-center gap-2"
        role="tablist"
        aria-label={t("label")}
      >
        {SLIDES.map(({ key }, index) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={t(`${key}.title`)}
            onClick={() => setActive(index)}
            className={cn(
              "relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-all duration-500",
              index === active ? "w-8" : "w-1.5 hover:bg-white/45",
            )}
          >
            {index === active && (
              <span
                key={`${active}`}
                className="showcase-dot absolute inset-y-0 start-0 rounded-full bg-white"
                style={{
                  animationDuration: `${INTERVAL_MS}ms`,
                  animationPlayState: paused ? "paused" : "running",
                }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

