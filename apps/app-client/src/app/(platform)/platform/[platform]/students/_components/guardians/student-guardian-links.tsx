"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { type GuardianLink, useGuardianLinkActions, useGuardianLinks } from "../../_hooks/use-guardian-links";

const STATUS_TONE = { PENDING: "warning", APPROVED: "success", REJECTED: "muted", REVOKED: "muted" } as const;

export function StudentGuardianLinks({ studentId, suggestedEmail }: { studentId: string; suggestedEmail: string | null }) {
  const t = useTranslations("guardians.links");
  const { can } = usePlatform();
  const editable = can("PLATFORM_GUARDIAN_LINKS");
  const links = useGuardianLinks({ student: studentId });
  const { add } = useGuardianLinkActions();
  const [email, setEmail] = useState(suggestedEmail ?? "");
  const active = (links.data?.links ?? []).filter((link) => link.status === "PENDING" || link.status === "APPROVED");

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{t("accountsTitle")}</p>
        <p className="text-xs text-muted-foreground">{t("accountsHint")}</p>
      </div>
      {links.isPending ? (
        <Skeleton className="h-10 rounded-lg" />
      ) : active.length ? (
        <ul className="divide-y rounded-lg border">
          {active.map((link) => (
            <LinkRow key={link._id} link={link} editable={editable} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noAccounts")}</p>
      )}
      {editable && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add.mutate({ student: studentId, email: email.trim() }, { onSuccess: () => setEmail("") });
          }}
        >
          <Input type="email" dir="ltr" className="h-9 min-w-56 flex-1" value={email} placeholder={t("emailPlaceholder")} aria-label={t("emailPlaceholder")} onChange={(event) => setEmail(event.target.value)} />
          <Button type="submit" size="sm" disabled={add.isPending || !email.trim()}>
            {t("add")}
          </Button>
        </form>
      )}
      {add.error && <p className="text-sm text-destructive">{add.error.message}</p>}
      {add.isSuccess && <p className="text-sm text-success">{t("added")}</p>}
    </div>
  );
}

function LinkRow({ link, editable }: { link: GuardianLink; editable: boolean }) {
  const t = useTranslations("guardians.links");
  const { revoke } = useGuardianLinkActions();
  const [revoking, setRevoking] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <li className="space-y-2 px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate">
          <LtrText>{link.email}</LtrText>
          {link.name ? <span className="text-muted-foreground"> · {link.name}</span> : null}
        </span>
        <Badge variant={STATUS_TONE[link.status]}>{t(`status.${link.status}`)}</Badge>
        <span className="text-xs text-muted-foreground">{link.claimed ? t("claimed") : t("notClaimed")}</span>
        {editable && !revoking && (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setRevoking(true)}>
            {t("revoke")}
          </Button>
        )}
      </div>
      {revoking && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            revoke.mutate({ link: link._id, reason: reason.trim() }, { onSuccess: () => setRevoking(false) });
          }}
        >
          <Input className="h-9 min-w-48 flex-1" maxLength={300} value={reason} placeholder={t("revokeReason")} aria-label={t("revokeReason")} onChange={(event) => setReason(event.target.value)} />
          <Button type="submit" size="sm" variant="destructive" disabled={revoke.isPending || !reason.trim()}>
            {t("revoke")}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setRevoking(false)}>
            {t("cancel")}
          </Button>
        </form>
      )}
      {revoke.error && <p className="text-destructive">{revoke.error.message}</p>}
    </li>
  );
}
