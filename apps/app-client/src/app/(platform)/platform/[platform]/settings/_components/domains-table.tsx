"use client";

import {
  IconCircleCheck,
  IconClock,
  IconDots,
  IconExternalLink,
  IconLock,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconStar,
  IconTrash,
  IconWorld,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { PlatformDomain } from "@/lib/types/platforms";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";

export type DomainActions = {
  verify: (id: string) => void;
  setPrimary: (id: string) => void;
  toggle: (domain: PlatformDomain) => void;
  remove: (id: string) => void;
};

export function DomainsTable({
  domains,
  isLoading,
  isFetching,
  error,
  onRetry,
  editable,
  busy,
  pendingId,
  verifyMessage,
  actions,
}: {
  domains: PlatformDomain[];
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  editable: boolean;
  busy: boolean;
  pendingId: string | null;
  verifyMessage: { id: string; message: string } | null;
  actions: DomainActions;
}) {
  const t = useTranslations("platformDomains");
  const date = useDateFormat();

  const unverified = domains.filter((item) => !item.verified);

  const columns: DataColumn<PlatformDomain>[] = [
    {
      key: "domain",
      label: t("colDomain"),
      primary: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <IconWorld className="size-6 shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0">
            <a
              href={`https://${item.domain}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-sm font-medium hover:text-primary"
            >
              <LtrText>{item.domain}</LtrText>
              <IconExternalLink className="size-3.5 text-muted-foreground" />
            </a>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {item.primary && (
                <Badge bordered size="sm">
                  <IconStar className="fill-current" />
                  {t("primary")}
                </Badge>
              )}
              {item.ssl && (
                <Badge variant="muted" bordered size="sm">
                  <IconLock />
                  SSL
                </Badge>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      label: t("colStatus"),
      render: (item) =>
        !item.verified ? (
          <Badge variant="warning" bordered size="lg">
            <IconClock />
            {t("pending")}
          </Badge>
        ) : item.enabled ? (
          <Badge variant="success" bordered size="lg">
            <IconCircleCheck />
            {t("statusLive")}
          </Badge>
        ) : (
          <Badge variant="muted" bordered size="lg">
            <IconPlayerPause />
            {t("disabled")}
          </Badge>
        ),
    },
    {
      key: "added",
      label: t("colAdded"),
      num: true,
      sortValue: (item) => item.createdAt ?? "",
      render: (item) => date.long(item.createdAt, "—"),
    },
    {
      key: "actions",
      label: <span className="sr-only">{t("colActions")}</span>,
      actions: true,
      align: "end",
      render: (item) =>
        editable ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={busy}
              aria-label={t("colActions")}
              className="inline-grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
            >
              {pendingId === item._id ? <Spinner className="size-4" /> : <IconDots className="size-4" />}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {!item.verified && (
                <DropdownMenuItem onClick={() => actions.verify(item._id)}>
                  <IconRefresh />
                  {t("verifyNow")}
                </DropdownMenuItem>
              )}
              {item.verified && !item.primary && (
                <DropdownMenuItem onClick={() => actions.setPrimary(item._id)}>
                  <IconStar />
                  {t("makePrimary")}
                </DropdownMenuItem>
              )}
              {item.verified && (
                <DropdownMenuItem onClick={() => actions.toggle(item)}>
                  {item.enabled ? <IconPlayerPause /> : <IconPlayerPlay />}
                  {item.enabled ? t("disable") : t("enable")}
                </DropdownMenuItem>
              )}
              {!item.primary && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => actions.remove(item._id)}>
                    <IconTrash />
                    {t("remove")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      {unverified.map((item) => (
        <section
          key={item._id}
          className="rounded-2xl border border-warning/30 bg-warning/[0.06] p-4 md:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <IconClock className="size-4 text-warning" />
                {t("pendingTitle")} ·{" "}
                <span className="font-mono">
                  <LtrText>{item.domain}</LtrText>
                </span>
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t("dnsHint")}</p>
            </div>

            {editable && (
              <Button
                size="sm"
                variant="outline"
                className="bg-background"
                disabled={busy}
                onClick={() => actions.verify(item._id)}
              >
                {pendingId === item._id ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <IconRefresh className="size-3.5" />
                )}
                {t("verifyNow")}
              </Button>
            )}
          </div>

          <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr_2fr]">
            <DnsField label={t("recordType")} value="TXT" />
            <DnsField label={t("recordName")} value={item.verificationRecordName} />
            <DnsField label={t("recordValue")} value={item.verificationCode} />
          </dl>

          {verifyMessage?.id === item._id && (
            <p className="mt-3 rounded-lg border border-warning/30 bg-background px-3 py-2 text-xs text-warning">
              {verifyMessage.message}
            </p>
          )}
        </section>
      ))}

      <DataTable
        data={domains}
        columns={columns}
        rowKey={(item) => item._id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        errorMessage={t("loadError")}
        onRetry={onRetry}
        caption={t("title")}
        dimRow={(item) => item.verified && !item.enabled}
        skeletonRows={2}
        emptyState={
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
            <IconWorld className="size-9 text-icon" aria-hidden="true" />
            <p className="text-sm font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-xs text-muted-foreground">{t("empty")}</p>
          </div>
        }
      />
    </div>
  );
}

function DnsField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border bg-background px-3 py-2">
      <dt className="text-[0.6875rem] text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate font-mono text-xs">
          <LtrText>{value}</LtrText>
        </code>
        <CopyButton value={value} />
      </dd>
    </div>
  );
}
