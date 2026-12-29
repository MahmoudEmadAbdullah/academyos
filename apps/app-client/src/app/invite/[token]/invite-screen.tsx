"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCheck, IconMailOff, IconShieldLock, IconUserCheck } from "@easy-edu/icons";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useFetch } from "@/hooks/core/use-fetch";
import { type InvitationView, useInvitationPreview, useInvitationResponse } from "@/hooks/platforms/use-my-invitations";
import { ApiError } from "@/lib/apis/graphql-client";
import { HOME_ROUTE, LOGIN_ROUTE, PENDING_INVITE_COOKIE, PROFILE_ROUTE, REGISTER_ROUTE } from "@/lib/constants/auth.constant";
import { platformHref } from "@/lib/utils/platform-path";

import PLATFORM_ACTIONS from "@/app/(platform)/platform/[platform]/settings/_graphql/team/platform-actions";

const DAY_SEC = 86_400;

const rememberInvite = (token: string) => {
  document.cookie = `${PENDING_INVITE_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${DAY_SEC}; samesite=lax`;
};
const forgetInvite = () => {
  document.cookie = `${PENDING_INVITE_COOKIE}=; path=/; max-age=0; samesite=lax`;
};

export function InviteScreen({ token, signedIn, userName }: { token: string; signedIn: boolean; userName: string | null }) {
  const t = useTranslations("invite");
  const router = useRouter();
  const preview = useInvitationPreview(token);
  const { accept, decline } = useInvitationResponse();

  const open = preview.data?.status === "PENDING";
  useEffect(() => {
    if (signedIn || preview.isError || (preview.data && !open)) forgetInvite();
    else if (open) rememberInvite(token);
  }, [signedIn, open, preview.isError, preview.data, token]);

  if (preview.isPending) {
    return (
      <Shell>
        <Skeleton className="mx-auto size-16 rounded-2xl" />
        <Skeleton className="mx-auto h-6 w-56" />
        <Skeleton className="h-28 rounded-xl" />
      </Shell>
    );
  }

  if (preview.isError || !preview.data) {
    return (
      <Shell>
        <Notice icon={IconMailOff} title={t("missingTitle")} body={t("missingBody")} />
        <Button nativeButton={false} variant="outline" render={<Link href={signedIn ? HOME_ROUTE : LOGIN_ROUTE} />}>
          {signedIn ? t("goHome") : t("signIn")}
        </Button>
      </Shell>
    );
  }

  const invitation = preview.data;

  if (accept.data) {
    return (
      <Shell>
        <Notice icon={IconUserCheck} title={t("acceptedTitle")} body={accept.data.message} />
        <Button onClick={() => router.push(platformHref(accept.data.platform, ""))}>{t("openPlatform", { name: invitation.platformName })}</Button>
      </Shell>
    );
  }

  if (!open) {
    return (
      <Shell>
        <PlatformHead invitation={invitation} />
        <Notice icon={IconAlertTriangle} title={t(`closed.${invitation.status}.title`)} body={t(`closed.${invitation.status}.body`)} />
        <Button nativeButton={false} variant="outline" render={<Link href={signedIn ? HOME_ROUTE : LOGIN_ROUTE} />}>
          {signedIn ? t("goHome") : t("signIn")}
        </Button>
      </Shell>
    );
  }

  const needsIdentifier = accept.error instanceof ApiError && accept.error.code === "IDENTIFIER_REQUIRED";
  const busy = accept.isPending || decline.isPending;

  return (
    <Shell>
      <PlatformHead invitation={invitation} />

      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold tracking-tight">{t("title", { platform: invitation.platformName })}</h1>
        <p className="text-sm text-muted-foreground">
          {invitation.invitedBy ? t("invitedBy", { name: invitation.invitedBy, role: invitation.roleTitle }) : t("invitedAs", { role: invitation.roleTitle })}
        </p>
      </div>

      <RoleScope invitation={invitation} />

      <p className="rounded-xl border bg-muted/40 p-3 text-center text-xs text-muted-foreground">
        {t(invitation.channel === "EMAIL" ? "sentToEmail" : "sentToPhone")}{" "}
        <bdi dir="ltr" className="font-medium text-foreground">
          {invitation.maskedIdentifier}
        </bdi>
      </p>

      {signedIn ? (
        <>
          {needsIdentifier ? (
            <div className="space-y-3 rounded-xl border border-warning/40 bg-warning/[0.06] p-3">
              <p className="text-sm">{accept.error?.message}</p>
              <Button nativeButton={false} className="w-full" render={<Link href={PROFILE_ROUTE} />}>
                {t(invitation.channel === "EMAIL" ? "addEmail" : "addPhone")}
              </Button>
              <p className="text-xs text-muted-foreground">{t("afterVerify")}</p>
            </div>
          ) : (
            (accept.error || decline.error) && <p className="text-center text-sm text-destructive">{(accept.error ?? decline.error)?.message}</p>
          )}

          {!needsIdentifier && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
              <Button disabled={busy} onClick={() => accept.mutate({ token })}>
                {accept.isPending ? <Spinner data-icon="inline-start" /> : <IconCheck data-icon="inline-start" />}
                {t("accept")}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => decline.mutate({ token }, { onSuccess: () => router.push(HOME_ROUTE) })}
              >
                {t("decline")}
              </Button>
            </div>
          )}
          {userName && <p className="text-center text-xs text-muted-foreground">{t("signedInAs", { name: userName })}</p>}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button nativeButton={false} render={<Link href={LOGIN_ROUTE} />}>
              {t("signIn")}
            </Button>
            <Button nativeButton={false} variant="outline" render={<Link href={REGISTER_ROUTE} />}>
              {t("register")}
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">{t("signInHint")}</p>
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="w-full max-w-md space-y-5 rounded-3xl border bg-card p-6 shadow-lg sm:p-8">{children}</div>;
}

function PlatformHead({ invitation }: { invitation: InvitationView }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <SafeImage
        src={invitation.platformLogo}
        alt={invitation.platformName}
        className="size-16 rounded-2xl shadow-md ring-1 ring-border"
        imgClassName="rounded-2xl bg-white object-cover"
        fallback={
          <span className="grid size-16 place-items-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground shadow-md">
            {invitation.platformName.trim().charAt(0)}
          </span>
        }
      />
    </div>
  );
}

function RoleScope({ invitation }: { invitation: InvitationView }) {
  const t = useTranslations("invite");
  const fetchQuery = useFetch();
  const locale = useLocale();
  const catalog = useQuery({
    queryKey: ["platform-actions", locale],
    staleTime: Infinity,
    queryFn: () =>
      fetchQuery<{ platformActions: { data: { domains: { title: string; actions: { action: string }[] }[] }[] } }>({
        query: PLATFORM_ACTIONS,
        anonymous: true,
      }).then((data) => data.platformActions.data),
  });

  const granted = new Set<string>(invitation.actions);
  const domains = (catalog.data ?? [])
    .flatMap((group) => group.domains)
    .filter((domain) => domain.actions.some((entry) => granted.has(entry.action)))
    .map((domain) => domain.title);

  return (
    <div className="space-y-2.5 rounded-xl border p-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <IconShieldLock className="size-4 text-primary" aria-hidden="true" />
        {t("scopeTitle", { role: invitation.roleTitle })}
      </p>
      {domains.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {domains.map((title) => (
            <li key={title} className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {title}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{t("scopeCount", { count: invitation.actions.length })}</p>
      )}
    </div>
  );
}

function Notice({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof IconMailOff;
  title: string;
  body: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Icon className="size-9 text-icon" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
