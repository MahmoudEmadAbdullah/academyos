"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { ADMIN_PAGES } from "@/lib/constants/navigation.constant";

export function HeaderSearch() {
  const t = useTranslations("header");
  const nav = useTranslations("nav");
  const router = useRouter();
  const { can } = useAdmin();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);

  const term = query.trim().toLowerCase();
  const results = ADMIN_PAGES.filter((page) => !page.scope || can(page.scope))
    .map((page) => ({ ...page, label: nav(page.labelKey), section: page.sectionKey ? nav(page.sectionKey) : "" }))
    .filter((page) => !term || `${page.label} ${page.section}`.toLowerCase().includes(term));

  const go = (href: string) => {
    setQuery("");
    setOpen(false);
    router.push(href);
  };

  return (
    <div className="relative w-full max-w-xl">
      <IconSearch className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls="header-search-results"
        aria-label={t("search")}
        value={query}
        placeholder={t("search")}
        onChange={(event) => {
          setQuery(event.target.value);
          setCursor(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") setCursor((value) => Math.min(value + 1, results.length - 1));
          else if (event.key === "ArrowUp") setCursor((value) => Math.max(value - 1, 0));
          else if (event.key === "Enter" && results[cursor]) go(results[cursor].href);
          else if (event.key === "Escape") setOpen(false);
          else return;
          event.preventDefault();
        }}
        className="h-11 w-full rounded-xl border bg-background ps-11 pe-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />

      {open && (
        <ul
          id="header-search-results"
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">{t("noResults")}</li>
          ) : (
            results.map((page, index) => {
              const Icon = page.icon;
              return (
                <li key={page.href} role="option" aria-selected={index === cursor}>
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      go(page.href);
                    }}
                    onMouseEnter={() => setCursor(index)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm",
                      index === cursor && "bg-accent",
                    )}
                  >
                    <Icon className="size-4.5 shrink-0 text-icon" aria-hidden="true" />
                    <span className="font-medium">{page.label}</span>
                    {page.section && <span className="ms-auto text-xs text-muted-foreground">{page.section}</span>}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
