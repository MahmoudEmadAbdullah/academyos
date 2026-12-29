"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { useUserMarketingAttribution } from "../_hooks/use-marketing";
import { useDimensionLabel, useMetricFormat } from "./shared";

export function UserSourceCard({ userId }: { userId: string }) {
  const t = useTranslations("marketing.userCard");
  const labelOf = useDimensionLabel();
  const fmt = useMetricFormat();
  const date = useDateFormat();
  const source = useUserMarketingAttribution(userId, true);
  const data = source.data;

  const rows: [string, React.ReactNode][] = data
    ? [
        [t("source"), data.last?.source ? `${labelOf("source", data.last.source, data.last.source)}${data.last.medium ? ` · ${labelOf("medium", data.last.medium, data.last.medium)}` : ""}` : t("direct")],
        [
          t("campaign"),
          data.campaign ? (
            <Link href={`/marketing/campaigns/${data.campaign._id}`} className="text-primary hover:underline">
              {data.campaign.name}
            </Link>
          ) : (
            (data.last?.campaign ?? "—")
          ),
        ],
        ...(data.link ? ([[t("link"), <span key="link" className="font-mono text-xs" dir="ltr">/{data.link.code}</span>]] as [string, React.ReactNode][]) : []),
        ...(data.content || data.audience ? ([[t("content"), [data.content?.name, data.audience?.name].filter(Boolean).join(" · ")]] as [string, React.ReactNode][]) : []),
        ...(data.first ? ([[t("first"), [data.first.source, data.first.campaign].filter(Boolean).join(" · ")]] as [string, React.ReactNode][]) : []),
        [t("heardFrom"), data.heardFrom ? labelOf("heard_from", data.heardFrom, data.heardFrom) : "—"],
        [t("segment"), [data.segment && labelOf("segment", data.segment, data.segment), data.students && labelOf("students", data.students, data.students)].filter(Boolean).join(" · ") || "—"],
        ...(data.page ? ([[t("page"), `${data.page.slug}${data.page.cta ? ` · ${data.page.cta}` : ""}`]] as [string, React.ReactNode][]) : []),
        ...(data.referral ? ([[t("referral"), data.referral]] as [string, React.ReactNode][]) : []),
        [t("paid"), data.firstPaidAt ? `${fmt.money(data.cashMinor)} · ${date.long(data.firstPaidAt, "")}` : t("notPaid")],
      ]
    : [];

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{t("title")}</h3>
      {source.isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : source.isError ? (
        <p className="rounded-2xl border p-4 text-sm text-destructive">{source.error.message}</p>
      ) : !data ? (
        <p className="rounded-2xl border p-4 text-sm text-muted-foreground">{t("unknown")}</p>
      ) : (
        <dl className="divide-y rounded-2xl border text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 truncate text-end" dir="auto">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
