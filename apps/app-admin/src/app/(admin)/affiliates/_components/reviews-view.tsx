"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconShieldCheck, IconShieldX } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type ReviewItem, useAffiliateReviews, useDecideAffiliateReferral } from "../_hooks/use-affiliates";
import { CURRENCY, IdentityCell, pagerOf } from "./shared";

export function ReviewsView() {
  const t = useTranslations("affiliates");
  const money = useMoneyFormat();
  const date = useDateFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const decide = useDecideAffiliateReferral();
  const [page, setPage] = useState(1);
  const list = useAffiliateReviews(page);

  const act = async (row: ReviewItem, decision: "clear" | "rejected") => {
    const ok = await confirm({
      title: t(`review.${decision}Title`),
      description: t(`review.${decision}Hint`, { amount: money(row.heldMinor, CURRENCY) }),
      confirmLabel: t(`review.${decision}`),
      destructive: decision === "rejected",
    });
    if (ok) decide.mutate({ id: row.referral._id, decision });
  };

  const columns: DataColumn<ReviewItem>[] = [
    { key: "referred", label: t("col.referred"), primary: true, render: (row) => <IdentityCell identity={row.referral.referred} /> },
    {
      key: "affiliate",
      label: t("col.affiliate"),
      render: (row) => (
        <Link href={`/affiliates/${row.affiliate}`} className="block hover:underline">
          <IdentityCell identity={row.affiliateUser} />
        </Link>
      ),
    },
    {
      key: "flags",
      label: t("col.flags"),
      render: (row) => (
        <span className="flex flex-wrap gap-1.5">
          {row.referral.flags.map((flag) => (
            <Badge key={flag} variant="warning">
              {t(`flag.${flag}`)}
            </Badge>
          ))}
        </span>
      ),
    },
    { key: "code", label: t("col.code"), render: (row) => <LtrText className="font-mono">{row.referral.code}</LtrText> },
    { key: "held", label: t("col.held"), render: (row) => <span className="tabular-nums">{row.heldMinor ? money(row.heldMinor, CURRENCY) : "—"}</span> },
    { key: "date", label: t("col.joined"), render: (row) => <span className="text-muted-foreground">{date.long(row.referral.createdAt, "")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) =>
        can("AFFILIATES_WRITE") ? (
          <span className="flex gap-2">
            <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => act(row, "clear")}>
              <IconShieldCheck data-icon="inline-start" />
              {t("review.clear")}
            </Button>
            <Button size="sm" variant="outline" className="border-destructive/40 text-destructive" disabled={decide.isPending} onClick={() => act(row, "rejected")}>
              <IconShieldX data-icon="inline-start" />
              {t("review.rejected")}
            </Button>
          </span>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      {decide.error && <p className="text-sm text-destructive">{decide.error.message}</p>}
      <ListCard>
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          rowKey={(row) => row.referral._id}
          isLoading={list.isPending}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => list.refetch()}
          caption={t("reviewsTitle")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconShieldCheck} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("review.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("review.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={pagerOf(list.data?.pagination)}
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
