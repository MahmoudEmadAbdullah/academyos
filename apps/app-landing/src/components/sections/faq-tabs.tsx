"use client";

import { useState } from "react";
import { IconHelpCircle, IconPlus } from "@easy-edu/icons";
import { cn } from "cn";

export type FaqTab = { key: string; title: string; items: { key: string; question: string; answer: string }[] };

export function FaqTabs({ tabs, tabsAria }: { tabs: FaqTab[]; tabsAria: string }) {
  const [active, setActive] = useState(tabs[0]?.key ?? "");

  return (
    <>
      {tabs.length > 1 && (
        <div className="faq-tabs rv" role="tablist" aria-label={tabsAria}>
          {tabs.map((tab) => (
            <button
              type="button"
              role="tab"
              key={tab.key}
              id={`faq-tab-${tab.key}`}
              aria-selected={active === tab.key}
              aria-controls={`faq-panel-${tab.key}`}
              className={cn(active === tab.key && "on")}
              onClick={() => setActive(tab.key)}
            >
              {tab.title}
            </button>
          ))}
        </div>
      )}

      {tabs.map((tab) => (
        <div
          className="faq-cols rv"
          role="tabpanel"
          key={tab.key}
          id={`faq-panel-${tab.key}`}
          aria-labelledby={`faq-tab-${tab.key}`}
          hidden={active !== tab.key}
        >
          {tab.items.map((item, index) => (
            <details className="fq" name={`faq-${tab.key}`} key={item.key} open={index === 0}>
              <summary>
                <IconHelpCircle className="i fq-ic" aria-hidden="true" />
                <span>{item.question}</span>
                <span className="pm">
                  <IconPlus className="i" aria-hidden="true" />
                </span>
              </summary>
              <p className="a">{item.answer}</p>
            </details>
          ))}
        </div>
      ))}
    </>
  );
}
