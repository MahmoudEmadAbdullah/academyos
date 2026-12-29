"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconAlertTriangle, IconBan, IconCheck, IconChevronRight, IconCircleCheck, IconCrown, IconExternalLink, IconMinus, IconShieldLock } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { formatBytes } from "@/lib/utils/format-bytes";

import { GrantDialog } from "../../subscriptions/_components/grant-dialog";
import type { SubscriptionRow } from "../../subscriptions/_hooks/use-subscriptions";
import { ImpersonateDialog } from "../../users/_components/impersonate-dialog";
import { type PlatformUsage, usePlatform, useSetPlatformStatus } from "../_hooks/use-platforms";

const BILLING_BADGE: Record<string, "success" | "default" | "destructive" | "muted"> = { active: "success", trialing: "default", expired: "destructive", legacy: "muted" };

function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-5 py-8 text-center text-sm text-muted-foreground">{children}</p>;

export function PlatformView({ id }: { id: string }) {
  const t = useTranslations("platforms");
  const format = useFormatter();
  const date = useDateFormat();
  const money = useMoneyFormat();
  const confirm = useConfirm();
  const arabic = useLocale().startsWith("ar");
  const { can } = useAdmin();

  const detail = usePlatform(id);
  const setStatus = useSetPlatformStatus();
  const [entering, setEntering] = useState(false);
  const [granting, setGranting] = useState(false);

  const pick = (text: { ar: string; en: string }) => (arabic ? text.ar || text.en : text.en || text.ar);
  const number = (value: number) => format.number(value);

  const back = (
    <Link href="/platforms" className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
      <IconChevronRight className="size-4 ltr:rotate-180" aria-hidden="true" />
      {t("back")}
    </Link>
  );

  if (detail.isPending) {
    return (
      <div className="space-y-6">
        {back}
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <div className="space-y-6">
        {back}
        <section className="rounded-2xl border bg-card">
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconAlertTriangle} size="lg" />
            <p className="font-medium">{t("loadErrorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{detail.error?.message ?? t("loadError")}</p>
            <Button variant="outline" size="sm" onClick={() => detail.refetch()}>
              {t("retry")}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const { platform, domains, members, membersTotal, languages, media, billing } = detail.data;
  const active = platform.status === "ACTIVE";

  const toggle = async () => {
    const ok = await confirm({
      title: t(active ? "suspendTitle" : "activateTitle"),
      description: t(active ? "suspendHint" : "activateHint", { name: platform.name }),
      confirmLabel: t(active ? "suspend" : "activate"),
      destructive: active,
    });
    if (ok) setStatus.mutate({ platform: platform._id, status: active ? "SUSPENDED" : "ACTIVE" });
  };

  const grantRow: SubscriptionRow = {
    _id: platform._id,
    planKey: billing?.planKey ?? "",
    planName: { ar: "", en: "" },
    period: null,
    state: billing?.state === "expired" ? "expired" : billing?.state === "active" ? "paid" : "trial",
    startsAt: billing?.startsAt ?? "",
    endsAt: billing?.endsAt ?? "",
    daysLeft: 0,
    autoRenew: false,
    source: "admin",
    platform: { _id: platform._id, name: platform.name, subdomain: platform.subdomain, owner: platform.owner },
  };

  const numbers = billing?.entitlements.filter((item) => item.kind !== "FEATURE") ?? [];
  const features = billing?.entitlements.filter((item) => item.kind === "FEATURE") ?? [];
  const usage = (item: PlatformUsage) => {
    const limit = item.limit ?? 0;
    const used = item.used ?? 0;
    return { limit, used, ratio: limit > 0 ? Math.min(1, used / limit) : 0, full: limit >= 0 && used >= limit && limit > 0 };
  };
  const mediaRatio = media.quotaBytes ? Math.min(1, media.usedBytes / media.quotaBytes) : 0;

  return (
    <div className="space-y-6">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
            {platform.name}
            <Badge variant={active ? "success" : "destructive"}>
              {active && <BadgeDot />}
              {t(`status.${platform.status}`)}
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground">
            <LtrText>{platform.url}</LtrText>
          </p>
          {platform.description && <p className="max-w-2xl text-sm text-muted-foreground">{platform.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" nativeButton={false} render={<a href={platform.url} target="_blank" rel="noopener noreferrer" />}>
            <IconExternalLink data-icon="inline-start" />
            {t("open")}
          </Button>
          {can("PLATFORMS_IMPERSONATE") && (
            <Button onClick={() => setEntering(true)}>
              <IconShieldLock data-icon="inline-start" />
              {t("enter")}
            </Button>
          )}
          {can("PLATFORMS_WRITE") &&
            (active ? (
              <Button variant="destructive" disabled={setStatus.isPending} onClick={toggle}>
                <IconBan data-icon="inline-start" />
                {t("suspend")}
              </Button>
            ) : (
              <Button disabled={setStatus.isPending} className="bg-success/12 text-success hover:bg-success/20" onClick={toggle}>
                <IconCircleCheck data-icon="inline-start" />
                {t("activate")}
              </Button>
            ))}
        </div>
      </header>

      {setStatus.error && <p className="text-sm text-destructive">{setStatus.error.message}</p>}

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-1">
          <Card title={t("section.owner")}>
            {platform.owner ? (
              <div className="flex items-center gap-3 p-5">
                <UserAvatar name={platform.owner.fullname} shape="rounded" className="size-10" />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">{platform.owner.fullname}</p>
                  {platform.owner.email && (
                    <p className="truncate text-muted-foreground">
                      <LtrText>{platform.owner.email}</LtrText>
                    </p>
                  )}
                  {platform.owner.phone && (
                    <p className="truncate text-muted-foreground">
                      <LtrText numeric>{platform.owner.phone}</LtrText>
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <Empty>{t("noOwner")}</Empty>
            )}
            <dl className="divide-y border-t text-sm">
              {(
                [
                  [t("field.subdomain"), <LtrText key="s">{platform.subdomain}</LtrText>],
                  [t("field.createdAt"), date.long(platform.createdAt)],
                  [t("field.country"), platform.settings.country?.name ?? "—"],
                  [t("field.currency"), platform.settings.currency?.currencyCode ?? "—"],
                  ...(billing ? ([[t("field.ownerBalance"), <span key="b" className="font-medium tabular-nums">{money(billing.ownerBalanceMinor, "EGP")}</span>]] as const) : []),
                ] as [string, React.ReactNode][]
              ).map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 px-5 py-2.5">
                  <dt className="shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 truncate text-end">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title={t("section.media")}>
            <div className="space-y-2 p-5 text-sm">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold tabular-nums" dir="ltr">
                  {formatBytes(media.usedBytes, number)} / {media.quotaBytes === null ? t("mediaUnlimited") : formatBytes(media.quotaBytes, number)}
                </span>
                <span className="text-muted-foreground">{t("files", { count: media.files })}</span>
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={t("section.media")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(mediaRatio * 100)}>
                <div className={cn("h-full rounded-full", mediaRatio >= 0.9 ? "bg-warning" : "bg-primary")} style={{ width: `${mediaRatio * 100}%` }} />
              </div>
            </div>
          </Card>

          <Card title={t("section.languages")}>
            {languages.length ? (
              <ul className="divide-y text-sm">
                {languages.map((item) => (
                  <li key={item._id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <span>
                      {item.language.nativeName} <LtrText className="text-xs text-muted-foreground">{item.locale}</LtrText>
                    </span>
                    <span className="flex gap-1.5">
                      {item.isDefault && <Badge>{t("defaultLanguage")}</Badge>}
                      {!item.published && <Badge variant="muted">{t("unpublished")}</Badge>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t("noLanguages")}</Empty>
            )}
          </Card>
        </div>

        <div className="space-y-4 xl:col-span-2">
          {billing && (
            <Card
              title={t("section.subscription")}
              aside={
                can("BILLING_WRITE") && (
                  <Button size="sm" variant="secondary" onClick={() => setGranting(true)}>
                    <IconCrown data-icon="inline-start" />
                    {t("grant")}
                  </Button>
                )
              }
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-5 py-4 text-sm">
                <p className="flex items-center gap-2">
                  <span className="text-muted-foreground">{t("field.plan")}</span>
                  <LtrText className="font-semibold">{billing.planKey ?? "—"}</LtrText>
                  <Badge variant={BILLING_BADGE[billing.state] ?? "muted"}>{["active", "trialing", "expired", "legacy"].includes(billing.state) ? t(`billing.${billing.state}`) : billing.state}</Badge>
                </p>
                {billing.endsAt && (
                  <p>
                    <span className="text-muted-foreground">{t("field.endsAt")} </span>
                    {date.long(billing.endsAt)}
                  </p>
                )}
              </div>

              {numbers.length > 0 && (
                <ul className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
                  {numbers.map((item) => {
                    const row = usage(item);
                    const unlimited = row.limit < 0;
                    return (
                      <li key={item.key} className="text-sm">
                        <p className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate">{pick(item.label)}</span>
                          <span className={cn("shrink-0 tabular-nums", row.full ? "font-semibold text-warning" : "text-muted-foreground")} dir="ltr">
                            {number(row.used)} / {unlimited ? "∞" : number(row.limit)}
                          </span>
                        </p>
                        {!unlimited && (
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                            <div className={cn("h-full rounded-full", row.full ? "bg-warning" : "bg-primary")} style={{ width: `${row.ratio * 100}%` }} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {features.length > 0 && (
                <ul className="grid gap-x-6 gap-y-1.5 border-t p-5 text-sm sm:grid-cols-2">
                  {features.map((item) => (
                    <li key={item.key} className={cn("flex items-center gap-2", !item.enabled && "text-muted-foreground")}>
                      {item.enabled ? <IconCheck className="size-4 shrink-0 text-success" aria-hidden="true" /> : <IconMinus className="size-4 shrink-0" aria-hidden="true" />}
                      <span className="min-w-0 truncate">{pick(item.label)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {billing.overrides.length > 0 && (
                <div className="border-t p-5">
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("overrides")}</p>
                  <ul className="space-y-1.5 text-sm">
                    {billing.overrides.map((item) => (
                      <li key={item.key} className="flex flex-wrap items-baseline justify-between gap-3">
                        <span>
                          <LtrText className="font-mono text-xs">{item.key}</LtrText>
                          <span className="ms-2 font-medium">{item.enabled !== null ? t(item.enabled ? "on" : "off") : item.limit !== null && item.limit < 0 ? "∞" : number(item.limit ?? 0)}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.reason}
                          {item.expiresAt && ` · ${t("until", { date: date.long(item.expiresAt) })}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          <Card title={t("section.domains")}>
            {domains.length ? (
              <ul className="divide-y text-sm">
                {domains.map((item) => (
                  <li key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
                    <LtrText className="font-medium">{item.domain}</LtrText>
                    <span className="flex flex-wrap gap-1.5">
                      {item.primary && <Badge>{t("domain.primary")}</Badge>}
                      <Badge variant={item.verified ? "success" : "warning"}>{t(item.verified ? "domain.verified" : "domain.unverified")}</Badge>
                      {item.ssl && <Badge variant="success">SSL</Badge>}
                      {!item.enabled && <Badge variant="muted">{t("domain.disabled")}</Badge>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t("noDomains")}</Empty>
            )}
          </Card>

          <Card title={t("section.team")} aside={<span className="text-sm text-muted-foreground">{t("members", { count: membersTotal })}</span>}>
            {members.length ? (
              <ul className="divide-y text-sm">
                {members.map((member) => (
                  <li key={member._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar name={member.user.fullname} shape="rounded" className="size-8" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{member.user.fullname}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          <LtrText numeric={!member.user.email}>{member.user.email ?? member.user.phone ?? ""}</LtrText>
                        </p>
                      </div>
                    </div>
                    <span className="flex flex-wrap gap-1.5">
                      <Badge variant={member.role.key === "OWNER" ? "default" : "muted"}>{member.role.title}</Badge>
                      {member.status !== "ACCEPTED" && <Badge variant="warning">{["PENDING", "REJECTED", "REMOVED"].includes(member.status) ? t(`member.${member.status}`) : member.status}</Badge>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{t("noMembers")}</Empty>
            )}
          </Card>
        </div>
      </div>

      <ImpersonateDialog
        platform={entering ? { _id: platform._id, name: platform.name, subdomain: platform.subdomain, url: platform.url, status: platform.status, createdAt: platform.createdAt } : null}
        onClose={() => setEntering(false)}
      />
      <GrantDialog target={granting ? grantRow : null} onClose={() => setGranting(false)} />
    </div>
  );
}
