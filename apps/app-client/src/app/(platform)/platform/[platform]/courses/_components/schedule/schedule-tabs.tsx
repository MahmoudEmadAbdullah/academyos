"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { ScheduleView } from "./schedule-view";
import { BoardView } from "./board/board-view";
import { usePlatform } from "@/components/providers/components/platform.provider";

export function ScheduleTabs() {
  const t = useTranslations("schedule");
  const pathname = usePathname();
  const param = useSearchParams().get("tab");
  const { scoped } = usePlatform();
  const tabs = (["board", "week"] as const).filter((key) => (key === "board" ? !scoped : scoped));
  const fallback = tabs[0];
  const tab = (tabs as readonly string[]).includes(param ?? "") ? (param as (typeof tabs)[number]) : fallback;

  return (
    <div className="space-y-4">
      {tabs.length > 1 && (
      <nav className="flex gap-1 border-b" aria-label={t("tabsLabel")}>
        {tabs.map((key) => (
          <Link
            key={key}
            href={key === fallback ? pathname : `${pathname}?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`tabs.${key}`)}
          </Link>
        ))}
      </nav>
      )}
      {tab === "board" ? <BoardView /> : <ScheduleView />}
    </div>
  );
}
