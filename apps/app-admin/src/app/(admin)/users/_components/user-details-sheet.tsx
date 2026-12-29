"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconBan, IconCircleCheck, IconExternalLink, IconSchool, IconShieldLock } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { IconBadge } from "@/components/custom/icon-badge";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { ImpersonateDialog } from "./impersonate-dialog";
import { UserSourceCard } from "../../marketing/_components/user-source-card";
import { type ListedUser, type UserPlatform, useSetPlatformStatus, useUserPlatforms } from "../_hooks/use-users";

export function UserDetailsSheet({ user, onClose }: { user: ListedUser | null; onClose: () => void }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const format = useFormatter();
  const money = useMoneyFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const side = useLocale().startsWith("ar") ? "left" : "right";

  const seesPlatforms = can("PLATFORMS_READ");
  const platforms = useUserPlatforms(user?._id ?? null, seesPlatforms);
  const setStatus = useSetPlatformStatus();
  const [entering, setEntering] = useState<UserPlatform | null>(null);

  const moment = (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "long", timeStyle: "short" }) : "—");

  const toggle = async (platform: UserPlatform) => {
    const suspend = platform.status === "ACTIVE";
    const ok = await confirm({
      title: t(suspend ? "details.suspendTitle" : "details.activateTitle"),
      description: t(suspend ? "details.suspendHint" : "details.activateHint", { name: platform.name }),
      confirmLabel: t(suspend ? "details.suspend" : "details.activate"),
      destructive: suspend,
    });
    if (ok) setStatus.mutate({ platform: platform._id, status: suspend ? "SUSPENDED" : "ACTIVE" });
  };

  const verified = Boolean(user && (user.emailVerified || user.phoneVerified));
  const rows: [string, React.ReactNode][] = user
    ? [
        [t("details.name"), user.fullname],
        [
          t("col.email"),
          user.email ? (
            <span className="inline-flex items-center gap-1.5">
              <LtrText>{user.email}</LtrText>
              <CopyButton value={user.email} />
            </span>
          ) : (
            "—"
          ),
        ],
        [
          t("col.phone"),
          user.phone ? (
            <span className="inline-flex items-center gap-1.5">
              <LtrText numeric>{user.phone}</LtrText>
              <CopyButton value={user.phone} />
            </span>
          ) : (
            "—"
          ),
        ],
        [t("col.type"), user.isAdmin ? t("type.admin") : user.platforms > 0 ? t("type.owner", { count: user.platforms }) : t("type.user")],
        [
          t("col.verified"),
          <Badge key="v" variant={verified ? "success" : "muted"}>
            <BadgeDot />
            {verified ? t("verified") : t("unverified")}
          </Badge>,
        ],
        [t("col.status"), <Badge key="b" variant={user.blocked ? "destructive" : "success"}>{user.blocked ? t("blocked") : t("notBlocked")}</Badge>],
        ...(user.balanceMinor !== null
          ? ([[t("col.wallet"), <span key="w" className="font-medium tabular-nums">{money(user.balanceMinor, "EGP")}</span>]] as [string, React.ReactNode][])
          : []),
        [t("col.lastSeen"), moment(user.lastSeen)],
        [t("col.createdAt"), moment(user.createdAt)],
      ]
    : [];

  return (
    <Sheet open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className="gap-0 data-[side=left]:w-full data-[side=left]:sm:max-w-xl data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {user && (
          <>
            <SheetHeader className="border-b p-5">
              <SheetTitle className="text-lg font-semibold">{t("details.title")}</SheetTitle>
              <SheetDescription>{user.fullname}</SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t("details.info")}</h3>
                <dl className="divide-y rounded-2xl border text-sm">
                  {rows.map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5">
                      <dt className="shrink-0 text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 truncate text-end">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {can("MARKETING_READ") && <UserSourceCard userId={user._id} />}

              {seesPlatforms && (
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold">{t("details.platforms")}</h3>

                  {platforms.isPending ? (
                    <Skeleton className="h-16 rounded-2xl" />
                  ) : platforms.isError ? (
                    <p className="rounded-2xl border p-4 text-sm text-destructive">{platforms.error.message}</p>
                  ) : platforms.data.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border py-14 text-center">
                      <IconBadge icon={IconSchool} size="lg" />
                      <div className="space-y-1">
                        <p className="font-medium">{t("details.noPlatformsTitle")}</p>
                        <p className="max-w-sm text-sm text-muted-foreground">{t("details.noPlatforms")}</p>
                      </div>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {platforms.data.map((platform) => {
                        const active = platform.status === "ACTIVE";
                        return (
                          <li key={platform._id} className="flex flex-wrap items-center gap-3 rounded-2xl border p-3">
                            <IconBadge icon={IconSchool} size="md" />
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-2 truncate font-medium">
                                {platform.name}
                                {!active && <Badge variant="destructive">{t("details.suspended")}</Badge>}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                <LtrText>{platform.subdomain}</LtrText>
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Button size="sm" variant="secondary" nativeButton={false} render={<a href={platform.url} target="_blank" rel="noopener noreferrer" />}>
                                <IconExternalLink data-icon="inline-start" />
                                {t("details.open")}
                              </Button>
                              {can("PLATFORMS_IMPERSONATE") && (
                                <Button size="sm" onClick={() => setEntering(platform)}>
                                  <IconShieldLock data-icon="inline-start" />
                                  {t("impersonate.action")}
                                </Button>
                              )}
                              {can("PLATFORMS_WRITE") &&
                                (active ? (
                                  <Button size="sm" variant="destructive" disabled={setStatus.isPending} onClick={() => toggle(platform)}>
                                    <IconBan data-icon="inline-start" />
                                    {t("details.suspend")}
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    disabled={setStatus.isPending}
                                    className="bg-success/12 text-success hover:bg-success/20"
                                    onClick={() => toggle(platform)}
                                  >
                                    <IconCircleCheck data-icon="inline-start" />
                                    {t("details.activate")}
                                  </Button>
                                ))}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {setStatus.error && <p className="text-sm text-destructive">{setStatus.error.message}</p>}
                </section>
              )}
            </div>

            <SheetFooter className="border-t p-5">
              <Button variant="outline" onClick={onClose}>
                {common("close")}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
      <ImpersonateDialog platform={entering} onClose={() => setEntering(null)} />
    </Sheet>
  );
}
