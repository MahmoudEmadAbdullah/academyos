"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBrush,
  IconId,
  IconLanguage,
  IconLink,
  IconLock,
  IconTrash,
  IconUsers,
  IconWorld,
  type TablerIcon,
} from "@easy-edu/icons";
import { useLocale, useTranslations } from "next-intl";

import { IconBadge } from "@/components/custom/icon-badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { ApiError } from "@/lib/apis/graphql-client";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { SETTINGS_ROOT } from "@/lib/constants/navigation.constant";
import { platformHref } from "@/lib/utils/platform-path";

import { useDeletePlatform } from "../_hooks/use-delete-platform";
import { usePlatformDomains } from "../_hooks/use-platform-domains";
import { usePlatformLanguages } from "../_hooks/use-platform-settings";

export function DangerSection() {
  const t = useTranslations("platformSettings");
  const locale = useLocale();
  const router = useRouter();
  const { platform, subdomain, access } = usePlatform();
  const isOwner = Boolean(access?.isOwner);

  const remove = useDeletePlatform();
  const domains = usePlatformDomains();
  const languages = usePlatformLanguages();

  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const matches = confirmation.trim().toLowerCase() === platform.subdomain;

  const onDelete = async () => {
    try {
      const result = await remove.mutateAsync();
      if (result.success) {
        router.replace(HOME_ROUTE);
        router.refresh();
      }
    } catch {
    }
  };

  const Forward = locale === "ar" ? IconArrowLeft : IconArrowRight;

  const consequences: { key: string; icon: TablerIcon; title: string; body: React.ReactNode }[] = [
    {
      key: "access",
      icon: IconLock,
      title: t("lossAccessTitle"),
      body: t("lossAccessBody"),
    },
    {
      key: "address",
      icon: IconLink,
      title: t("lossAddressTitle"),
      body: t.rich("lossAddressBody", {
        address: platform.subdomain,
        domain: (chunks) => <LtrText className="font-mono">{chunks}</LtrText>,
      }),
    },
    {
      key: "domains",
      icon: IconWorld,
      title: t("lossDomainsTitle"),
      body: domains.data
        ? t("lossDomainsBody", { count: domains.data.length })
        : t("lossDomainsFallback"),
    },
    {
      key: "languages",
      icon: IconLanguage,
      title: t("lossLanguagesTitle"),
      body: languages.data
        ? t("lossLanguagesBody", { count: languages.data.length })
        : t("lossLanguagesFallback"),
    },
    {
      key: "theme",
      icon: IconBrush,
      title: t("lossThemeTitle"),
      body: t("lossThemeBody"),
    },
    {
      key: "team",
      icon: IconUsers,
      title: t("lossTeamTitle"),
      body: t("lossTeamBody"),
    },
  ];

  const alternatives = [
    {
      key: "identity",
      icon: IconId,
      title: t("altIdentityTitle"),
      body: t("altIdentityBody"),
      href: platformHref(subdomain, `${SETTINGS_ROOT}/general`),
    },
    {
      key: "address",
      icon: IconLink,
      title: t("altAddressTitle"),
      body: t("altAddressBody"),
      href: platformHref(subdomain, `${SETTINGS_ROOT}/domains`),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{t("dangerTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("dangerSubtitle")}</p>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section className="overflow-hidden rounded-2xl border border-destructive/30 bg-card">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-destructive/20 bg-destructive/[0.04] px-5 py-4 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <IconBadge icon={IconTrash} tone="danger" className="rounded-xl" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{t("deletePlatform")}</h2>
                <p className="text-xs text-muted-foreground">{t("deleteSubtitle")}</p>
              </div>
            </div>

            {isOwner && (
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirmation("");
                  setOpen(true);
                }}
              >
                <IconTrash className="size-4" />
                {t("deletePlatform")}
              </Button>
            )}
          </header>

          <div className="p-5 md:p-6">
            <p className="mb-3 text-sm font-medium">{t("lossTitle")}</p>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {consequences.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3"
                >
                  <item.icon className="size-6 shrink-0 text-destructive" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            {!isOwner && (
              <Alert className="mt-4">
                <IconLock />
                <AlertDescription>{t("ownerOnly")}</AlertDescription>
              </Alert>
            )}
          </div>
        </section>

        <aside className="overflow-hidden rounded-2xl border bg-card">
          <header className="border-b px-5 py-4">
            <h2 className="text-base font-semibold">{t("altTitle")}</h2>
            <p className="text-xs text-muted-foreground">{t("altSubtitle")}</p>
          </header>
          <ul className="divide-y">
            {alternatives.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50"
                >
                  <IconBadge icon={item.icon} className="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.body}</p>
                  </div>
                  <Forward className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <Dialog open={open} onOpenChange={(next) => !remove.isPending && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <IconAlertTriangle className="size-5" />
              {t("deleteDialogTitle", { name: platform.name })}
            </DialogTitle>
            <DialogDescription>{t("deleteDialogBody")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label htmlFor="confirm-subdomain" className="text-sm">
              {t("deleteConfirmLabel")}{" "}
              <LtrText className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold">
                {platform.subdomain}
              </LtrText>
            </label>
            <Input
              id="confirm-subdomain"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              disabled={remove.isPending}
              className="h-10 font-mono text-start"
            />
          </div>

          {remove.isError && (
            <Alert variant="destructive">
              <IconAlertCircle />
              <AlertDescription>
                {remove.error instanceof ApiError ? remove.error.message : t("saveError")}
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button variant="outline" disabled={remove.isPending} onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={!matches || remove.isPending}
              onClick={onDelete}
            >
              {remove.isPending && <Spinner className="size-3.5" />}
              {t("deleteFinal")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
