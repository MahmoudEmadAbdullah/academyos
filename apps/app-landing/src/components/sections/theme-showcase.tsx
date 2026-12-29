"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "cn";

export type ShowcaseItem = {
  key: string;
  name: string;
  description: string;
  tags: string[];
  cover: string | null;
  demoUrl: string | null;
  installs: string;
  rating: { value: string; label: string } | null;
  isDefault: boolean;
};

const AUTOPLAY_MS = 2200;
const AUTOPLAY_HOLD_MS = 4000;

const centerOf = (rect: DOMRect) => rect.left + rect.width / 2;

function centerIndex(element: HTMLElement) {
  const center = centerOf(element.getBoundingClientRect());
  let best = 0;
  let distance = Infinity;
  Array.from(element.children).forEach((child, index) => {
    const gap = Math.abs(centerOf(child.getBoundingClientRect()) - center);
    if (gap < distance) {
      distance = gap;
      best = index;
    }
  });
  return best;
}

type Labels = { preview: string; create: string; by: string; defaultBadge: string; prev: string; next: string; list: string };

export function ThemeShowcase({ items, createHref, labels }: { items: ShowcaseItem[]; createHref: string; labels: Labels }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [overflow, setOverflow] = useState(false);
  const paused = useRef(false);
  const holdUntil = useRef(0);

  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    setOverflow(element.scrollWidth > element.clientWidth + 4);
    setActive(centerIndex(element));
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    element.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [measure]);

  const go = (step: 1 | -1) => {
    const element = track.current;
    const card = element?.children[0] as HTMLElement | undefined;
    if (!element || !card) return;
    const rtl = getComputedStyle(element).direction === "rtl";
    const width = card.getBoundingClientRect().width + 20;
    element.scrollBy({ left: width * step * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const hold = () => {
    holdUntil.current = Date.now() + AUTOPLAY_HOLD_MS;
  };

  useEffect(() => {
    const element = track.current;
    if (!element || !overflow || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let onScreen = false;
    let direction: 1 | -1 = 1;
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    }, { threshold: 0.4 });
    observer.observe(element);
    const timer = window.setInterval(() => {
      if (!onScreen || paused.current || document.hidden || Date.now() < holdUntil.current) return;
      const index = centerIndex(element);
      if (index >= element.children.length - 1) direction = -1;
      else if (index <= 0) direction = 1;
      const target = element.children[index + direction].getBoundingClientRect();
      element.scrollTo({ left: element.scrollLeft + centerOf(target) - centerOf(element.getBoundingClientRect()), behavior: "smooth" });
    }, AUTOPLAY_MS);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [overflow]);

  return (
    <div
      className="tsc rv"
      data-overflow={overflow || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
      }}
      onPointerDown={hold}
      onWheel={hold}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) paused.current = true;
      }}
      onBlurCapture={() => {
        paused.current = false;
      }}
    >
      <ul ref={track} className="tsc-track" aria-label={labels.list}>
        {items.map((item, index) => (
          <li key={item.key} className={cn("tsc-card", index === active && "is-active")}>
            {item.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="tsc-cover" src={item.cover} alt="" loading={index < 2 ? "eager" : "lazy"} decoding="async" />
            ) : (
              <span className="tsc-cover tsc-cover--empty" aria-hidden="true" />
            )}

            <span className="tsc-tag" aria-hidden="true">
              {item.name}
            </span>

            <div className="tsc-panel">
              {item.isDefault && <span className="tsc-badge">{labels.defaultBadge}</span>}
              <h3 className="tsc-name">{item.name}</h3>
              {item.description && <p className="tsc-desc">{item.description}</p>}
              {item.tags.length > 0 && (
                <ul className="tsc-chips">
                  {item.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
              <p className="tsc-meta">
                <span>{labels.by}</span>
                <span aria-hidden="true">·</span>
                <span>{item.installs}</span>
                {item.rating && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span aria-label={item.rating.label}>★ {item.rating.value}</span>
                  </>
                )}
              </p>
              <div className="tsc-actions">
                <a className="tsc-btn tsc-btn--primary" href={createHref}>
                  {labels.create}
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="tsc-arrow">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
                {item.demoUrl && (
                  <a className="tsc-btn tsc-btn--ghost" href={item.demoUrl} target="_blank" rel="noopener">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    {labels.preview}
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <button type="button" className="tsc-nav tsc-nav--prev" onClick={() => go(-1)} aria-label={labels.prev}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
      <button type="button" className="tsc-nav tsc-nav--next" onClick={() => go(1)} aria-label={labels.next}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
