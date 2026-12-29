"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconFilter,
  IconSearch,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

export type SearchTab<V extends string> = {
  value: V;
  label: string;
  count?: number;
};

export type SearchChip = {
  key: string;
  label: string;
  value: string;
};

type Props<V extends string> = {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  searchable?: boolean;

  tabs?: SearchTab<V>[];
  tab?: V;
  onTabChange?: (value: V) => void;

  chips?: SearchChip[];
  onClearChip?: (key: string) => void;
  onClearAll?: () => void;

  countLabel?: string;
  pending?: boolean;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

export function SearchBar<V extends string>({
  value,
  onValueChange,
  placeholder,
  debounceMs = 350,
  searchable = true,
  tabs,
  tab,
  onTabChange,
  chips,
  onClearChip,
  onClearAll,
  countLabel,
  pending,
  filters,
  actions,
  className,
}: Props<V>) {
  const t = useTranslations("common");
  const [typed, setTyped] = useState(value);
  const [showFilters, setShowFilters] = useState(false);

  const [committed, setCommitted] = useState(value);

  const notify = useRef(onValueChange);
  useEffect(() => {
    notify.current = onValueChange;
  });

  if (value !== committed) {
    setCommitted(value);
    setTyped(value);
  }

  useEffect(() => {
    if (typed === committed) return;

    const timer = setTimeout(() => {
      setCommitted(typed);
      notify.current(typed);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [typed, committed, debounceMs]);

  const waiting = pending || typed !== committed;

  const clearSearch = () => {
    setTyped("");
    setCommitted("");
    notify.current("");
  };

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {tabs && tabs.length > 0 && (
          <div className="flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-muted p-0.5">
            {tabs.map((option) => {
              const active = option.value === tab;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTabChange?.(option.value)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                  {option.count !== undefined && (
                    <span
                      data-num
                      className={cn(
                        "rounded-full px-1.5 text-[0.625rem]",
                        active
                          ? "bg-primary/10 text-primary"
                          : "bg-card text-muted-foreground",
                      )}
                    >
                      {option.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {searchable && (
          <div className="relative w-full sm:w-72">
            <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              type="search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder={placeholder}
              className="h-9 w-full ps-8.5 pe-8.5"
            />

            <span className="absolute end-2 top-1/2 grid -translate-y-1/2 place-items-center">
              {waiting ? (
                <Spinner className="size-3.5 text-muted-foreground" />
              ) : (
                typed && (
                  <button
                    type="button"
                    aria-label={t("clear")}
                    onClick={clearSearch}
                    className="rounded-md p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <IconX className="size-3.5" />
                  </button>
                )
              )}
            </span>
          </div>
        )}

        {filters && (
          <Button
            size="sm"
            variant="outline"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((open) => !open)}
          >
            <IconFilter className="size-4" />
            {t("filter")}
          </Button>
        )}

        {actions}

        {countLabel && (
          <span className="ms-auto text-xs text-muted-foreground">{countLabel}</span>
        )}
      </div>

      {filters && showFilters && (
        <div className="rounded-xl border bg-card p-3">{filters}</div>
      )}

      {chips && chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 py-1 ps-2.5 pe-1 text-xs text-primary"
            >
              <span>
                <span className="font-semibold">{chip.label}:</span> {chip.value}
              </span>
              {onClearChip && (
                <button
                  type="button"
                  aria-label={t("clear")}
                  onClick={() => onClearChip(chip.key)}
                  className="rounded-full p-0.5 opacity-65 transition-opacity hover:opacity-100"
                >
                  <IconX className="size-3" />
                </button>
              )}
            </span>
          ))}

          {chips.length > 1 && onClearAll && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              {t("clearAll")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
