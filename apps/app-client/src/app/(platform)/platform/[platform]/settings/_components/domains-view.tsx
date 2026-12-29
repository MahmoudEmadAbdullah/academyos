"use client";

import { useState } from "react";
import {
  IconAlertCircle,
  IconBrandWhatsapp,
  IconCircleCheck,
  IconExternalLink,
  IconLink,
  IconShare,
  IconStack2,
  IconWorld,
  IconWorldPlus,
  IconFileText,
  IconRefresh,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { IconBadge } from "@/components/custom/icon-badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { ApiError } from "@/lib/apis/graphql-client";
import type { PlatformDomain } from "@/lib/types/platforms";

import {
  useAddDomain,
  usePlatformDomains,
  useRemoveDomain,
  useSetPrimaryDomain,
  useToggleDomain,
  useVerifyDomain,
} from "../_hooks/use-platform-domains";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { CustomDomainCard } from "./custom-domain-card";
import { DomainsTable } from "./domains-table";
import { SettingsHero } from "./settings-hero";
import { SubdomainCard } from "./subdomain-card";

export function DomainsView() {
  const t = useTranslations("platformDomains");
  const { platform, can } = usePlatform();
  const editable = can("PLATFORM_DOMAINS_WRITE");

  const domains = usePlatformDomains();
  const add = useAddDomain();
  const verify = useVerifyDomain();
  const setPrimary = useSetPrimaryDomain();
  const toggle = useToggleDomain();
  const remove = useRemoveDomain();

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<{ id: string; message: string } | null>(
    null,
  );

  const list = domains.data ?? [];
  const live = list.filter((item) => item.verified && item.enabled);
  const primary = live.find((item) => item.primary);

  const liveUrl = primary ? `https://${primary.domain}` : platform.url;

  const busy =
    add.isPending ||
    verify.isPending ||
    setPrimary.isPending ||
    toggle.isPending ||
    remove.isPending;

  const run = async (id: string, action: () => Promise<unknown>) => {
    setPendingId(id);
    try {
      await action();
      await domains.refetch();
    } catch {
    } finally {
      setPendingId(null);
    }
  };

  const onAdd = async (domain: string) => {
    try {
      const result = await add.mutateAsync(domain);
      await domains.refetch();
      return result.success;
    } catch {
      return false;
    }
  };

  const onVerify = (id: string) =>
    run(id, async () => {
      setVerifyMessage(null);
      try {
        const result = await verify.mutateAsync(id);
        if (!result.success) setVerifyMessage({ id, message: result.message });
      } catch (error) {
        setVerifyMessage({
          id,
          message: error instanceof ApiError ? error.message : t("saveError"),
        });
      }
    });

  const failure = add.error ?? setPrimary.error ?? toggle.error ?? remove.error;

  return (
    <div className="space-y-6">
      <SettingsHero
        title={t("pageTitle")}
        description={t("pageSubtitle")}
        stats={[
          { key: "custom", icon: IconWorld, label: t("statCustom"), value: list.length },
          {
            key: "live",
            icon: IconCircleCheck,
            tone: "success",
            label: t("statLive"),
            value: live.length,
          },
        ]}
      />

      <ShareCard url={liveUrl} />

      {failure && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>
            {failure instanceof ApiError ? failure.message : t("saveError")}
          </AlertDescription>
        </Alert>
      )}

      <section className="space-y-4">
        <SectionTitle icon={IconStack2} title={t("chooseTitle")} subtitle={t("chooseSubtitle")} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SubdomainCard />
          <CustomDomainCard editable={editable} onAdd={onAdd} pending={add.isPending} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <StepTile index={1} icon={IconWorldPlus} title={t("step1Title")} body={t("step1Body")} />
        <StepTile index={2} icon={IconFileText} title={t("step2Title")} body={t("step2Body")} />
        <StepTile index={3} icon={IconRefresh} title={t("step3Title")} body={t("step3Body")} />
      </div>

      <section className="space-y-4">
        <SectionTitle icon={IconWorld} title={t("title")} subtitle={t("tableSubtitle")} />
        <DomainsTable
          domains={list}
          isLoading={domains.isPending}
          isFetching={domains.isFetching}
          error={domains.error}
          onRetry={() => domains.refetch()}
          editable={editable}
          busy={busy}
          pendingId={pendingId}
          verifyMessage={verifyMessage}
          actions={{
            verify: onVerify,
            setPrimary: (id) => run(id, () => setPrimary.mutateAsync(id)),
            toggle: (domain: PlatformDomain) =>
              run(domain._id, () =>
                toggle.mutateAsync({ domain: domain._id, enabled: !domain.enabled }),
              ),
            remove: (id) => run(id, () => remove.mutateAsync(id)),
          }}
        />
        {!editable && <p className="text-xs text-muted-foreground">{t("readOnly")}</p>}
      </section>
    </div>
  );
}

function ShareCard({ url }: { url: string }) {
  const t = useTranslations("platformDomains");
  const display = url.replace(/^https?:\/\//, "");

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-linear-to-l from-secondary/60 to-card p-5 ltr:bg-linear-to-r">
      <div className="min-w-0 space-y-1.5">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
          <IconShare className="size-4" />
          {t("shareTitle")}
        </p>
        <p className="text-xs text-muted-foreground">{t("shareHint")}</p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-full items-center gap-1.5 font-mono text-sm font-medium hover:text-primary"
        >
          <IconLink className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">
            <LtrText>{display}</LtrText>
          </span>
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background ps-3 pe-1.5 text-sm">
          {t("copyLink")}
          <CopyButton value={url} />
        </span>
        <Button
          variant="outline"
          className="h-9 bg-background"
          nativeButton={false}
          render={<a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" />}
        >
          <IconBrandWhatsapp className="size-4 text-success" />
          {t("whatsapp")}
        </Button>
        <Button
          variant="outline"
          className="h-9 bg-background"
          nativeButton={false}
          render={<a href={url} target="_blank" rel="noreferrer" />}
        >
          <IconExternalLink className="size-4" />
          {t("open")}
        </Button>
      </div>
    </section>
  );
}

function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: typeof IconWorld;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <IconBadge icon={icon} className="rounded-xl" />
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}

function StepTile({
  index,
  icon,
  title,
  body,
}: {
  index: number;
  icon: typeof IconWorld;
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
      <IconBadge icon={icon} tone="accent" className="rounded-xl" />
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold">
          <span data-num className="me-1.5 text-muted-foreground">
            {index}.
          </span>
          {title}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
