"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconCheck, IconClockHour4, IconMailOpened, IconShieldCheck, IconUser } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type InvitationView, useInvitationResponse, useMyInvitations } from "@/hooks/platforms/use-my-invitations";
import { platformHref } from "@/lib/utils/platform-path";

const DAY_MS = 86_400_000;

export function MyInvitations() {
  const t = useTranslations("invite");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const invitations = useMyInvitations();
  const { accept, decline } = useInvitationResponse();

  const list = invitations.data ?? [];
  const busy = accept.isPending || decline.isPending;
  const acting = (mutation: typeof accept | typeof decline, id: string) =>
    mutation.isPending && mutation.variables && "id" in mutation.variables && mutation.variables.id === id;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="relative" />}>
        <IconShieldCheck className="size-4 text-primary" aria-hidden="true" />
        {t("requests")}
        {list.length > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--coral-500)] px-1.5 text-[11px] font-semibold text-[var(--blue-950)] tabular-nums">
            {list.length}
          </span>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-xl gap-0 overflow-hidden p-0">
        <DialogHeader className="gap-3 bg-gradient-to-b from-secondary/80 to-transparent p-6 pb-4">
          <IconBadge icon={IconShieldCheck} size="md" />
          <div className="space-y-1">
            <DialogTitle className="text-lg font-semibold">{t("requests")}</DialogTitle>
            <DialogDescription>{t("requestsSubtitle")}</DialogDescription>
          </div>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto p-6 pt-2">
          {invitations.isPending ? (
            <Skeleton className="h-36 rounded-2xl" />
          ) : invitations.isError ? (
            <p className="py-8 text-center text-sm text-destructive">{invitations.error.message}</p>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconMailOpened} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
              </div>
            </div>
          ) : (
            list.map((invitation) => (
              <InvitationCard
                key={invitation._id}
                invitation={invitation}
                busy={busy}
                accepting={Boolean(acting(accept, invitation._id))}
                declining={Boolean(acting(decline, invitation._id))}
                onAccept={() =>
                  accept.mutate(
                    { id: invitation._id },
                    { onSuccess: (result) => router.push(platformHref(result.platform, "")) },
                  )
                }
                onDecline={() => decline.mutate({ id: invitation._id })}
              />
            ))
          )}

          {(accept.error || decline.error) && (
            <p className="text-sm text-destructive">{(accept.error ?? decline.error)?.message}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InvitationCard({
  invitation,
  busy,
  accepting,
  declining,
  onAccept,
  onDecline,
}: {
  invitation: InvitationView;
  busy: boolean;
  accepting: boolean;
  declining: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const t = useTranslations("invite");
  const [daysLeft] = useState(() =>
    Math.max(0, Math.ceil((new Date(invitation.expiresAt).getTime() - Date.now()) / DAY_MS)),
  );

  return (
    <article className="rounded-2xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3">
        <SafeImage
          src={invitation.platformLogo}
          alt=""
          className="size-12 shrink-0 rounded-2xl ring-1 ring-border"
          imgClassName="rounded-2xl bg-white object-cover"
          fallback={
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-base font-semibold text-primary-foreground">
              {invitation.platformName.trim().charAt(0)}
            </span>
          }
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{invitation.platformName}</p>
          <p className="truncate text-xs text-muted-foreground">
            <bdi dir="ltr">{invitation.platformSubdomain}</bdi>
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
          <IconClockHour4 className="size-3.5" aria-hidden="true" />
          {t("expiresIn", { days: daysLeft })}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-muted/50 p-3 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <IconShieldCheck className="size-4 shrink-0 text-icon" aria-hidden="true" />
          <dt className="sr-only">{t("role")}</dt>
          <dd className="min-w-0 truncate">
            <span className="font-medium">{invitation.roleTitle}</span>
            <span className="text-muted-foreground"> · {t("scopeCount", { count: invitation.actions.length })}</span>
          </dd>
        </div>
        {invitation.invitedBy && (
          <div className="flex items-center gap-2">
            <IconUser className="size-4 shrink-0 text-icon" aria-hidden="true" />
            <dt className="sr-only">{t("from")}</dt>
            <dd className="min-w-0 truncate">{t("fromName", { name: invitation.invitedBy })}</dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex gap-2">
        <Button className="flex-1" disabled={busy} onClick={onAccept}>
          {accepting ? <Spinner data-icon="inline-start" /> : <IconCheck data-icon="inline-start" />}
          {t("accept")}
        </Button>
        <Button variant="outline" disabled={busy} onClick={onDecline}>
          {declining && <Spinner data-icon="inline-start" />}
          {t("decline")}
        </Button>
      </div>
    </article>
  );
}
