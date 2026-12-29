"use client";

import { useTranslations } from "next-intl";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";

import type { AffiliateStatus, CommissionState, Identity, PayoutStatus, ReferralReview } from "../_hooks/use-affiliates";

export const CURRENCY = "EGP";

export const STATUS_BADGE: Record<AffiliateStatus, "success" | "warning" | "muted"> = { active: "success", suspended: "warning", closed: "muted" };
export const PAYOUT_BADGE: Record<PayoutStatus, "success" | "warning" | "destructive" | "muted"> = {
  requested: "warning",
  paid: "success",
  rejected: "destructive",
  cancelled: "muted",
};
export const REVIEW_BADGE: Record<ReferralReview, "success" | "warning" | "destructive"> = { clear: "success", flagged: "warning", rejected: "destructive" };
export const STATE_BADGE: Record<CommissionState, "success" | "warning" | "destructive" | "muted" | "default"> = {
  available: "success",
  pending: "default",
  on_hold: "warning",
  reserved: "default",
  paid_out: "muted",
  reversed: "destructive",
};

export function IdentityCell({ identity }: { identity: Identity | null }) {
  const contact = identity?.email ?? identity?.phone ?? "";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar name={identity?.fullname} shape="rounded" className="size-8" />
      <div className="min-w-0">
        <p className="truncate font-medium">{identity?.fullname || "—"}</p>
        {contact && (
          <p className="truncate text-xs text-muted-foreground">
            <LtrText numeric={!identity?.email}>{contact}</LtrText>
          </p>
        )}
      </div>
    </div>
  );
}

export function AffiliateStatusBadge({ status }: { status: AffiliateStatus }) {
  const t = useTranslations("affiliates");
  return (
    <Badge variant={STATUS_BADGE[status]}>
      <BadgeDot />
      {t(`status.${status}`)}
    </Badge>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
  labelOf,
  countOf,
}: {
  options: (T | null)[];
  value: T | null;
  onChange: (value: T | null) => void;
  label: string;
  labelOf: (value: T | null) => string;
  countOf?: (value: T | null) => number | undefined;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {options.map((option) => {
        const count = countOf?.(option);
        const active = value === option;
        return (
          <button
            key={option ?? "all"}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option)}
            className={
              active
                ? "flex items-center gap-2 rounded-full border border-primary bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition-colors"
                : "flex items-center gap-2 rounded-full border bg-background px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            {labelOf(option)}
            {count !== undefined && (
              <span className={active ? "rounded-full bg-white/20 px-1.5 text-xs tabular-nums" : "rounded-full bg-muted px-1.5 text-xs tabular-nums"}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const pagerOf = (pagination: { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean } | undefined) =>
  pagination
    ? { page: pagination.page, limit: pagination.limit, totalItems: pagination.totalItems, totalPages: pagination.totalPages, hasPrev: pagination.hasPrev, hasNext: pagination.hasNext }
    : undefined;
