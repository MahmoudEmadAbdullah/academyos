"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconUserHeart } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { IconBadge } from "@/components/custom/icon-badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { type GuardianLink, useGuardianLinkActions, useGuardianLinks } from "../../_hooks/use-guardian-links";

export function GuardianRequests() {
  const t = useTranslations("guardians.links");
  const { can } = usePlatform();
  const editable = can("PLATFORM_GUARDIAN_LINKS");
  const requests = useGuardianLinks({ status: "PENDING" });

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 font-semibold">
          {t("requestsTitle")}
          {requests.data?.pending ? <Badge variant="warning">{requests.data.pending}</Badge> : null}
        </h2>
        <p className="text-sm text-muted-foreground">{t("requestsHint")}</p>
      </div>
      {requests.isPending ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : requests.error ? (
        <p className="text-sm text-destructive">{requests.error.message}</p>
      ) : !requests.data?.links.length ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconUserHeart} size="lg" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {requests.data.links.map((link) => (
            <RequestRow key={link._id} link={link} editable={editable} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RequestRow({ link, editable }: { link: GuardianLink; editable: boolean }) {
  const t = useTranslations("guardians.links");
  const format = useFormatter();
  const { decide } = useGuardianLinkActions();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <li className="space-y-2 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="font-medium">
            {link.name || <LtrText>{link.email}</LtrText>} <span className="text-muted-foreground">{t("forStudent", { student: link.studentName })}</span>
          </p>
          <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            <LtrText>{link.email}</LtrText>
            {link.phone && <LtrText>{link.phone}</LtrText>}
            {link.studentCode && <span>{t("code", { code: link.studentCode })}</span>}
            <span>{format.relativeTime(new Date(link.createdAt))}</span>
          </p>
          {link.matchesContact && <Badge variant="success">{t("matchesContact")}</Badge>}
        </div>
        {editable && !rejecting && (
          <div className="flex shrink-0 gap-2">
            <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ link: link._id, approve: true, reason: null })}>
              {t("approve")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRejecting(true)}>
              {t("reject")}
            </Button>
          </div>
        )}
      </div>
      {rejecting && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            decide.mutate({ link: link._id, approve: false, reason: reason.trim() }, { onSuccess: () => setRejecting(false) });
          }}
        >
          <Input className="h-9 min-w-56 flex-1" maxLength={300} value={reason} placeholder={t("rejectReason")} aria-label={t("rejectReason")} onChange={(event) => setReason(event.target.value)} />
          <Button type="submit" size="sm" variant="destructive" disabled={decide.isPending || !reason.trim()}>
            {t("reject")}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setRejecting(false)}>
            {t("cancel")}
          </Button>
        </form>
      )}
      {decide.error && <p className="text-destructive">{decide.error.message}</p>}
    </li>
  );
}
