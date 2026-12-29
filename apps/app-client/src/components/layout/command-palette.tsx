"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  type TablerIcon,
  IconArrowsUpDown,
  IconBrush,
  IconCornerDownLeft,
  IconPlus,
  IconSearch,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useOptionalPlatform } from "@/components/providers/components/platform.provider";
import { ASSISTANT } from "@/components/features/assistant/assistant.constant";
import { useOptionalAssistant } from "@/components/features/assistant/assistant.provider";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useMyPlatforms } from "@/hooks/platforms/use-my-platforms";
import { NEW_PLATFORM_ROUTE } from "@/lib/constants/auth.constant";
import { ACCOUNT_NAV, APPS_NAV, PLATFORM_NAV, SETTINGS_NAV } from "@/lib/constants/navigation.constant";
import { builderHref, platformHref } from "@/lib/utils/platform-path";

type Group = "actions" | "navigation" | "platforms" | "assistant";

type Entry = {
  id: string;
  group: Group;
  label: string;
  hint?: string;
  href: string;
  run?: () => void;
  icon?: TablerIcon;
  media?: React.ReactNode;
};

const GROUP_ORDER: Group[] = ["actions", "navigation", "platforms", "assistant"];

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

const noopSubscribe = () => () => {};

function useIsMac() {
  return useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}

function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      dir="ltr"
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded border border-border bg-muted px-1 font-mono text-[0.625rem] text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function CommandPalette() {
  const t = useTranslations("header");
  const tNav = useTranslations("nav");
  const router = useRouter();
  const isMac = useIsMac();
  const current = useOptionalPlatform();
  const assistant = useOptionalAssistant();
  const locale = useLocale();
  const assistantName = locale === "ar" ? ASSISTANT.name.ar : ASSISTANT.name.en;
  const AssistantIcon = ASSISTANT.icon;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);

  const platforms = useMyPlatforms({ enabled: touched });

  const openPalette = () => {
    setQuery("");
    setActive(0);
    setTouched(true);
    setOpen(true);
  };

  const openRef = useRef(openPalette);
  useEffect(() => {
    openRef.current = openPalette;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key?.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        openRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = [];

    list.push({
      id: "new-platform",
      group: "actions",
      label: t("actions.newPlatform"),
      href: NEW_PLATFORM_ROUTE,
      icon: IconPlus,
    });

    if (current) {
      list.push({
        id: "open-builder",
        group: "actions",
        label: t("actions.openBuilder"),
        href: builderHref(current.subdomain),
        icon: IconBrush,
      });

      for (const item of PLATFORM_NAV) {
        if (item.soon) continue;
        list.push({
          id: `nav:${item.labelKey}`,
          group: "navigation",
          label: item.selfLabelKey ? `${tNav(item.labelKey)} · ${tNav(item.selfLabelKey)}` : tNav(item.labelKey),
          href: platformHref(current.subdomain, item.href),
          icon: item.icon,
        });

        for (const child of item.children ?? []) {
          list.push({
            id: `nav:${child.labelKey}`,
            group: "navigation",
            label: `${tNav(item.labelKey)} · ${tNav(child.labelKey)}`,
            href: platformHref(current.subdomain, child.href),
            icon: child.icon,
          });
        }
      }

      for (const category of APPS_NAV) {
        for (const item of category.items) {
          if (item.soon) continue;
          list.push({
            id: `apps:${item.labelKey}`,
            group: "navigation",
            label: `${tNav("tabs.apps")} · ${tNav(item.labelKey)}`,
            href: platformHref(current.subdomain, item.href),
            icon: item.icon,
          });
        }
      }

      for (const item of SETTINGS_NAV) {
        list.push({
          id: `settings:${item.labelKey}`,
          group: "navigation",
          label: `${tNav("settings")} · ${tNav(item.labelKey)}`,
          href: platformHref(current.subdomain, item.href),
          icon: item.icon,
        });
      }
    }

    for (const item of ACCOUNT_NAV) {
      list.push({
        id: `account:${item.labelKey}`,
        group: "navigation",
        label: tNav(item.labelKey),
        href: item.href,
        icon: item.icon,
      });
    }

    for (const platform of platforms.data ?? []) {
      if (platform.subdomain === current?.subdomain) continue;
      list.push({
        id: `platform:${platform.subdomain}`,
        group: "platforms",
        label: platform.name,
        hint: platform.subdomain,
        href: platformHref(platform.subdomain),
        media: (
          <UserAvatar
            name={platform.name}
            src={platform.logo?.fileUrl}
            shape="rounded"
            size="xs"
            tone="brand"
          />
        ),
      });
    }

    return list;
  }, [current, platforms.data, t, tNav]);

  const results = useMemo(() => {
    const needle = normalize(query.trim());
    const matched = needle
      ? entries.filter((entry) =>
          normalize(`${entry.label} ${entry.hint ?? ""}`).includes(needle),
        )
      : entries;

    const ask: Entry[] =
      assistant && query.trim()
        ? [
            {
              id: "ask-assistant",
              group: "assistant",
              label: t("askAssistant", { name: assistantName, query: query.trim() }),
              href: "",
              run: () => {
                assistant.setOpen(true);
                assistant.send(query.trim());
              },
            },
          ]
        : [];
    const all = [...matched, ...ask];

    return GROUP_ORDER.flatMap((group) => all.filter((entry) => entry.group === group));
  }, [entries, query, assistant, assistantName, t]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const go = (entry: Entry | undefined) => {
    if (!entry) return;
    setOpen(false);
    if (entry.run) entry.run();
    else router.push(entry.href);
  };

  const onInputKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((activeIndex + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((activeIndex - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[activeIndex]);
    }
  };

  return (
    <>
      <div className="flex w-full max-w-md items-center gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center rounded-full border border-sidebar-border bg-background transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted/60 md:h-9">
          <button
            type="button"
            onClick={openPalette}
            className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-full px-3.5 text-sm text-muted-foreground outline-none"
          >
            <IconSearch className="size-4 shrink-0" />
            <span className="flex-1 truncate text-start">{t("search")}</span>
            <Kbd className="hidden sm:inline-flex">{isMac ? "⌘" : "Ctrl"} K</Kbd>
          </button>
          {assistant && (
            <button
              type="button"
              onClick={assistant.toggle}
              aria-expanded={assistant.open}
              title={assistantName}
              aria-label={t("openAssistant", { name: assistantName })}
              className="atlas-ring me-1 grid size-8 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
            >
              <AssistantIcon live className="size-6" />
            </button>
          )}
        </div>

        {assistant && (
          <button
            type="button"
            onClick={assistant.toggle}
            aria-expanded={assistant.open}
            title={assistantName}
            aria-label={t("openAssistant", { name: assistantName })}
            className="atlas-ring hidden size-10 shrink-0 place-items-center rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:grid"
          >
            <AssistantIcon live className="size-7" />
          </button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 data-ending-style:scale-100 data-starting-style:scale-100"
        >
          <DialogTitle className="sr-only">{t("search")}</DialogTitle>

          <div className="flex items-center gap-2 border-b border-border px-4">
            <IconSearch className="size-4.5 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder={t("searchPlaceholder")}
              aria-controls="command-palette-list"
              aria-activedescendant={
                results[activeIndex] ? `cmd-${results[activeIndex].id}` : undefined
              }
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <DialogPrimitive.Close
              aria-label={t("close")}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <IconX className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <div
            ref={listRef}
            id="command-palette-list"
            role="listbox"
            className="max-h-[min(24rem,60vh)] overflow-y-auto p-2"
          >
            {results.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {platforms.isFetching ? t("loading") : t("noResults")}
              </p>
            ) : (
              GROUP_ORDER.map((group) => {
                const items = results.filter((entry) => entry.group === group);
                if (!items.length) return null;

                return (
                  <div key={group} className="border-b border-border pb-1.5 mb-1.5 last:mb-0 last:border-0 last:pb-0">
                    <p className="px-2 pt-1.5 pb-1 text-xs text-muted-foreground">
                      {t(`groups.${group}`)}
                    </p>

                    {items.map((entry) => {
                      const index = results.indexOf(entry);
                      const selected = index === activeIndex;
                      const Icon = entry.icon;

                      return (
                        <div
                          key={entry.id}
                          id={`cmd-${entry.id}`}
                          role="option"
                          aria-selected={selected}
                          data-index={index}
                          onMouseMove={() => setActive(index)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => go(entry)}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm",
                            selected && "bg-muted",
                          )}
                        >
                          <span className="grid size-6 shrink-0 place-items-center text-muted-foreground">
                            {entry.group === "assistant" ? (
                              <AssistantIcon className="size-5" />
                            ) : Icon ? (
                              <Icon className="size-4.5" />
                            ) : (
                              entry.media
                            )}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                          {entry.hint && (
                            <span className="truncate text-xs text-muted-foreground">
                              <LtrText>{entry.hint}</LtrText>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-4 border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Kbd><IconArrowsUpDown className="size-3" /></Kbd>
              {t("hints.navigate")}
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd><IconCornerDownLeft className="size-3" /></Kbd>
              {t("hints.select")}
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>Esc</Kbd>
              {t("hints.close")}
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
