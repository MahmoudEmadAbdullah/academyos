"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck, IconLink } from "@easy-edu/icons";
import { cn } from "cn";

export function ReadingProgress({ target }: { target: string }) {
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = document.getElementById(target);
    if (!node || !bar.current) return;
    let frame = 0;
    const update = () => {
      const rect = node.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const ratio = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      bar.current?.style.setProperty("--p", String(ratio));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [target]);

  return <span ref={bar} className="ba-progress" aria-hidden="true" />;
}

export type TocItem = { id: string; text: string; sub: boolean };

export function ArticleToc({ items, label }: { items: TocItem[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const targets = items.map((item) => document.getElementById(item.id)).filter((node): node is HTMLElement => Boolean(node));
    if (!targets.length) return;
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let current = targets[0].id;
      for (const node of targets) if (node.getBoundingClientRect().top <= line) current = node.id;
      setActive(current);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);

  return (
    <nav aria-label={label} className="ba-toc">
      <p className="ba-toc-h">{label}</p>
      <ol>
        {items.map((item) => {
          return (
            <li key={item.id} className={item.sub ? "sub" : undefined}>
              <a href={`#${item.id}`} className={cn(active === item.id && "is-active")} aria-current={active === item.id ? "location" : undefined}>
                <span>{item.text}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CopyLink({ url, label, done }: { url: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <a
      href={url}
      className="ba-share-copy"
      onClick={async (event) => {
        if (!navigator.clipboard) return;
        event.preventDefault();
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.location.href = url;
        }
      }}
    >
      {copied ? <IconCheck className="i" aria-hidden="true" /> : <IconLink className="i" aria-hidden="true" />}
      <span aria-live="polite">{copied ? done : label}</span>
    </a>
  );
}
