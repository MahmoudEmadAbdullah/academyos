"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";

export function LegalToc({ items, label }: { items: { id: string; title: string }[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const targets = items.map((item) => document.getElementById(item.id)).filter((node): node is HTMLElement => Boolean(node));
    if (!targets.length) return;

    const pick = () => {
      const line = window.innerHeight * 0.4;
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
    <nav aria-label={label} className="lg-toc">
      <p className="lg-toc-h">{label}</p>
      <ol>
        {items.map((item, index) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className={cn(active === item.id && "is-active")} aria-current={active === item.id ? "location" : undefined}>
              <span className="lg-toc-n num">{String(index + 1).padStart(2, "0")}</span>
              {item.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
