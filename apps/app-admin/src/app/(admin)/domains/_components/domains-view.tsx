"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconCircleCheck, IconEye, IconLock, IconPower, IconRefresh, IconSchool, IconShieldCheck, IconShieldExclamation, IconStar, IconTrash, IconWorld } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { IconBadge } from "@/components/custom/icon-badge";
import { StatCard } from "@/components/custom/stat-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { DOMAINS_PAGE_SIZE, DOMAIN_FILTERS, type DomainFilter, type DomainRow, useDomainActions, useDomains } from "../_hooks/use-domains";

export function DomainsView() {
  const t = useTranslations("domains");
  const format = useFormatter();
  const date = useDateFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<DomainFilter | null>(null);
  const [search, setSearch] = useState("");

  const domains = useDomains(page, filter, search);
  const { verify, toggle, remove } = useDomainActions();
  const canWrite = can("PLATFORMS_WRITE");
  const counts = domains.data?.counts;
  const rows = domains.data?.data ?? [];
  const busy = verify.isPending || toggle.isPending || remove.isPending;
  const actionError = verify.error ?? toggle.error ?? remove.error;
  const number = (value: number | undefined) => format.number(value ?? 0);

  const removeRow = async (row: DomainRow) => {
    const ok = await confirm({ title: t("removeTitle"), description: t("removeHint", { domain: row.domain }), confirmLabel: t("remove"), destructive: true });
    if (ok) remove.mutate(row._id);
  };

  const action = "grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight">
          <IconWorld className="size-6 shrink-0 text-primary" aria-hidden="true" />
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label={t("stat.all")} value={number(counts?.all)} icon={IconWorld} loading={domains.isPending} />
        <StatCard label={t("stat.verified")} value={number(counts?.verified)} icon={IconCircleCheck} loading={domains.isPending} />
        <StatCard label={t("stat.unverified")} value={number(counts?.unverified)} icon={IconShieldExclamation} tone={counts?.unverified ? "warning" : "default"} loading={domains.isPending} />
        <StatCard label={t("stat.enabled")} value={number(counts?.enabled)} icon={IconShieldCheck} loading={domains.isPending} />
        <StatCard label={t("stat.ssl")} value={number(counts?.ssl)} icon={IconLock} loading={domains.isPending} />
        <StatCard label={t("stat.primary")} value={number(counts?.primary)} icon={IconStar} loading={domains.isPending} />
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 md:p-5">
        <ToolbarSearch
          value={search}
          onValueChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder={t("searchPlaceholder")}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
          {([null, ...DOMAIN_FILTERS] as const).map((option) => (
            <button
              key={option ?? "all"}
              type="button"
              aria-pressed={filter === option}
              onClick={() => {
                setFilter(option);
                setPage(1);
              }}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                filter === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`filter.${option ?? "all"}`)}
            </button>
          ))}
        </div>
      </section>

      {actionError && (
        <p className="text-sm text-destructive" role="alert">
          {actionError.message}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border bg-card">
        {domains.isPending ? (
          <div className="space-y-px">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-none" />
            ))}
          </div>
        ) : domains.isError ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconShieldExclamation} size="lg" />
            <p className="font-medium">{t("errorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{domains.error.message}</p>
            <Button variant="outline" size="sm" onClick={() => domains.refetch()}>
              {t("retry")}
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconWorld} size="lg" />
            <div className="space-y-1">
              <p className="font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{filter || search ? t("emptyFiltered") : t("emptyHint")}</p>
            </div>
          </div>
        ) : (
          <ul className={cn("divide-y", domains.isFetching && "opacity-70 transition-opacity")}>
            {rows.map((row) => (
              <li key={row._id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3.5">
                <div className="flex min-w-0 flex-1 basis-72 items-center gap-3">
                  {row.verified ? (
                    <IconShieldCheck className="size-6 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <IconShieldExclamation className="size-6 shrink-0 text-warning" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      <LtrText>{row.domain}</LtrText>
                    </p>
                    {row.scid && (
                      <p className="truncate text-end font-mono text-xs text-muted-foreground" dir="ltr">
                        {row.scid}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex w-44 shrink-0 items-center gap-2 text-sm">
                  <IconSchool className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {row.platform ? (
                    <Link
                      href={`/platforms/${row.platform._id}`}
                      title={row.platform.name}
                      className="truncate rounded underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <LtrText>{row.platform.subdomain}</LtrText>
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex w-72 shrink-0 flex-wrap gap-1.5">
                  <Badge variant={row.verified ? "success" : "warning"}>{t(row.verified ? "verified" : "unverified")}</Badge>
                  <Badge variant={row.ssl ? "success" : "muted"}>{t(row.ssl ? "ssl" : "noSsl")}</Badge>
                  <Badge variant={row.enabled ? "default" : "muted"}>{t(row.enabled ? "enabled" : "disabled")}</Badge>
                  {row.primary && <Badge variant="default">{t("primary")}</Badge>}
                </div>

                <span className="w-28 shrink-0 whitespace-nowrap text-xs text-muted-foreground">{date.long(row.createdAt)}</span>

                <div className="flex shrink-0 items-center gap-0.5">
                  {canWrite && (
                    <>
                      <button type="button" className={action} disabled={busy || row.verified} aria-label={t("actionVerify", { domain: row.domain })} title={t("verify")} onClick={() => verify.mutate(row._id)}>
                        <IconRefresh className={cn("size-5", verify.isPending && verify.variables === row._id && "animate-spin")} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={cn(action, row.enabled && "text-primary")}
                        disabled={busy || !row.verified || (row.primary && row.enabled)}
                        aria-label={t(row.enabled ? "actionDisable" : "actionEnable", { domain: row.domain })}
                        title={t(row.enabled ? "disable" : "enable")}
                        onClick={() => toggle.mutate({ domain: row._id, enabled: !row.enabled })}
                      >
                        <IconPower className="size-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {row.platform && (
                    <Link href={`/platforms/${row.platform._id}`} className={action} aria-label={t("actionView", { domain: row.domain })} title={t("view")}>
                      <IconEye className="size-5" aria-hidden="true" />
                    </Link>
                  )}
                  {canWrite && (
                    <button type="button" className={cn(action, "hover:bg-destructive/10 hover:text-destructive")} disabled={busy} aria-label={t("actionRemove", { domain: row.domain })} title={t("remove")} onClick={() => removeRow(row)}>
                      <IconTrash className="size-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {domains.data && domains.data.pagination.totalItems > 0 && (
          <div className="border-t bg-muted/40 px-5 pt-2 pb-3">
            <DataPager pagination={domains.data.pagination} onPageChange={setPage} pageSizeOptions={[DOMAINS_PAGE_SIZE]} />
          </div>
        )}
      </section>
    </div>
  );
}
