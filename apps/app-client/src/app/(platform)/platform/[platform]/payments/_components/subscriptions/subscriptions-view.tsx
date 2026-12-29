"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconRepeat, IconSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformSubscriptions } from "../../_hooks/use-subscriptions";
import { SubscriptionStateBadge, useAccessLine, useSubscriptionSummary } from "./subscription-parts";

const STATES = ["all", "active", "overdue", "expiring", "frozen", "ended"] as const;
const PAGE_SIZE = 50;

export function SubscriptionsView() {
  const t = useTranslations("subscriptions.list");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain } = usePlatform();
  const summary = useSubscriptionSummary();
  const access = useAccessLine();
  const [state, setState] = useState<(typeof STATES)[number]>("all");
  const [kind, setKind] = useState("");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const query = usePlatformSubscriptions({ state: state === "all" ? null : state, kind: kind || null, search, page });
  const data = query.data;
  const pages = data ? Math.max(1, Math.ceil(data.totalFiltered / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(["active", "overdue", "expiring", "frozen"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setState(key);
              setPage(1);
            }}
            className={cn("rounded-2xl border bg-card px-4 py-3 text-start transition-colors hover:bg-muted/40", state === key && "border-primary")}
          >
            <p className="text-xs text-muted-foreground">{t(`count.${key}`)}</p>
            <p className={cn("text-2xl font-semibold tabular-nums", key === "overdue" && data?.counts.overdue && "text-destructive")}>
              {data ? format.number(data.counts[key]) : "—"}
            </p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("state")}>
          {STATES.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={state === value}
              onClick={() => {
                setState(value);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                state === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`filter.${value}`)}
            </button>
          ))}
        </div>
        <NativeSelect value={kind} onChange={(event) => (setKind(event.target.value), setPage(1))} aria-label={t("kind")} className="h-8 w-40">
          <option value="">{t("kindAll")}</option>
          <option value="custom">{t("kindCustom")}</option>
          <option value="group">{t("kindGroup")}</option>
          <option value="online">{t("kindOnline")}</option>
        </NativeSelect>
        <div className="relative min-w-0 flex-1 basis-56">
          <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-icon" aria-hidden="true" />
          <Input value={typed} onChange={(event) => (setTyped(event.target.value), setPage(1))} placeholder={t("search")} className="h-8 ps-8" />
        </div>
      </div>

      {query.isPending ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : query.error ? (
        <p className="text-sm text-destructive">{query.error.message}</p>
      ) : !data?.subscriptions.length ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconRepeat className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <ul className="divide-y">
            {data.subscriptions.map((row) => (
              <li key={`${row.kind}:${row._id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 text-sm">
                <Link href={platformHref(subdomain, `/students/${row.student}`)} className="min-w-0 basis-44 font-medium hover:underline">
                  {row.studentName}
                  {row.studentCode ? <span className="ms-1.5 text-xs font-normal text-muted-foreground tabular-nums">{row.studentCode}</span> : null}
                </Link>
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {summary(row)}
                    {t("sep")}
                    {access(row)}
                  </p>
                </div>
                {row.dueMinor ? <span className="font-semibold tabular-nums text-destructive">{money(row.dueMinor, row.currency)}</span> : null}
                <SubscriptionStateBadge state={row.state} />
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-2 text-sm">
              <span className="text-muted-foreground">{t("page", { page, pages })}</span>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                  {t("previous")}
                </Button>
                <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>
                  {t("next")}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
