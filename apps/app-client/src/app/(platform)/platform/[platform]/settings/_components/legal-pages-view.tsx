"use client";

import Link from "next/link";
import { IconExternalLink, IconFileText, IconPencil, IconShieldCheck } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { IconBadge } from "@/components/custom/icon-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { platformHref } from "@/lib/utils/platform-path";

import { type PlatformLegalRow, usePlatformLegalPages, useSetLegalPublished } from "../_hooks/use-platform-legal";
import { SettingsHero } from "./settings-hero";

const ICONS = { privacy: IconShieldCheck, terms: IconFileText } as const;

export function LegalPagesView() {
  const t = useTranslations("legalPages");
  const pages = usePlatformLegalPages();
  const published = pages.data?.pages.filter((row) => row.page?.published).length ?? 0;

  return (
    <>
      <SettingsHero
        title={t("title")}
        description={t("subtitle")}
        stats={pages.data ? [{ key: "published", icon: IconShieldCheck, tone: "success", label: t("statPublished"), value: `${published} / ${pages.data.pages.length}` }] : undefined}
      />

      {pages.isError && (
        <Alert variant="destructive">
          <AlertDescription>{pages.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {pages.isPending
          ? [0, 1].map((index) => <Skeleton key={index} className="h-44 rounded-2xl" />)
          : pages.data?.pages.map((row) => <LegalCard key={row.key} row={row} />)}
      </div>
    </>
  );
}

function LegalCard({ row }: { row: PlatformLegalRow }) {
  const t = useTranslations("legalPages");
  const date = useDateFormat();
  const { platform, subdomain, can } = usePlatform();
  const setPublished = useSetLegalPublished();
  const editable = can("PLATFORM_LEGAL_WRITE");
  const page = row.page;

  const status = !page ? { label: t("status.empty"), variant: "muted" as const } : page.published ? { label: t("status.published"), variant: "success" as const } : { label: t("status.hidden"), variant: "warning" as const };
  const editHref = platformHref(subdomain, `/settings/legal/${row.key}`);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <div className="flex items-start gap-3">
        <IconBadge icon={ICONS[row.key]} size="md" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">{t(`name.${row.key}`)}</h2>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {page ? t("meta", { sections: page.sections.length, date: date.long(page.contentUpdatedAt) }) : t(`hint.${row.key}`)}
          </p>
        </div>
      </div>

      {page && (
        <label className="flex items-center justify-between gap-3 rounded-xl border bg-muted/30 px-3 py-2.5 text-sm">
          <span className="min-w-0">
            <span className="block font-medium">{t("publishLabel")}</span>
            <span className="block text-xs text-muted-foreground">{t("publishHint")}</span>
          </span>
          <Switch
            checked={page.published}
            disabled={!editable || setPublished.isPending}
            onCheckedChange={(published) => setPublished.mutate({ key: row.key, published })}
          />
        </label>
      )}
      {setPublished.error && <p className="text-sm text-destructive">{setPublished.error.message}</p>}

      <div className="mt-auto flex flex-wrap gap-2">
        <Button nativeButton={false} variant={page ? "outline" : "default"} render={<Link href={editHref} />}>
          <IconPencil data-icon="inline-start" />
          {page ? t("edit") : t("write")}
        </Button>
        {page?.published && (
          <Button variant="ghost" nativeButton={false} render={<a href={`${platform.url.replace(/\/$/, "")}${row.href}`} target="_blank" rel="noopener noreferrer" />}>
            <IconExternalLink data-icon="inline-start" />
            {t("viewOnSite")}
          </Button>
        )}
      </div>
    </section>
  );
}
