"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconArchive,
  IconChevronRight,
  IconCopy,
  IconDots,
  IconDownload,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconPencil,
  IconRocket,
  IconSchool,
  IconStack2,
  IconStar,
} from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { STATUS_BADGE, type Theme, type ThemeVersion, useTheme, useThemeActions, versionLabel } from "../_hooks/use-themes";
import { CloneVersionDialog } from "./clone-version-dialog";
import { PreviewVersionDialog } from "./preview-version-dialog";
import { ThemeCover } from "./theme-cover";
import { ThemeDialog } from "./theme-dialog";
import { ThemeReviews } from "./theme-reviews";
import { VersionSheet } from "./version-sheet";

export function ThemeView({ id }: { id: string }) {
  const t = useTranslations("themes");
  const format = useFormatter();
  const date = useDateFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();

  const detail = useTheme(id);
  const { setDefault, archive, publishVersion, setHidden } = useThemeActions();
  const canWrite = can("THEMES_WRITE");

  const [editing, setEditing] = useState<Theme | null>(null);
  const [viewing, setViewing] = useState<ThemeVersion | null>(null);
  const [cloning, setCloning] = useState<ThemeVersion | null>(null);
  const [previewing, setPreviewing] = useState<ThemeVersion | null>(null);

  const back = (
    <Link href="/themes" className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
      <IconChevronRight className="size-4 ltr:rotate-180" aria-hidden="true" />
      {t("back")}
    </Link>
  );

  if (detail.isPending) {
    return (
      <div className="space-y-6">
        {back}
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <div className="space-y-6">
        {back}
        <section className="rounded-2xl border bg-card">
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconAlertTriangle} size="lg" />
            <p className="font-medium">{t("loadErrorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{detail.error?.message ?? t("loadError")}</p>
            <Button variant="outline" size="sm" onClick={() => detail.refetch()}>
              {t("retry")}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const { theme, versions } = detail.data;
  const latest = versions[0] ?? null;
  const published = versions.filter((version) => version.status === "PUBLISHED").length;
  const actionError = setDefault.error ?? archive.error ?? publishVersion.error ?? setHidden.error;

  const toggleHidden = async () => {
    if (theme.hidden) return setHidden.mutate({ theme: theme._id, hidden: false });
    const ok = await confirm({ title: t("hideTitle"), description: t("hideHint", { name: theme.name, count: theme.platformsUsing ?? 0 }), confirmLabel: t("hide") });
    if (ok) setHidden.mutate({ theme: theme._id, hidden: true });
  };

  const publish = async (version: ThemeVersion) => {
    const ok = await confirm({ title: t("publishTitle"), description: t("publishHint", { version: versionLabel(version) }), confirmLabel: t("publish") });
    if (ok) publishVersion.mutate(version._id);
  };

  const makeDefault = async () => {
    const ok = await confirm({ title: t("defaultTitle"), description: t("defaultHint", { name: theme.name }), confirmLabel: t("makeDefault") });
    if (ok) setDefault.mutate(theme._id);
  };

  const remove = async () => {
    const ok = await confirm({
      title: t("archiveTitle"),
      description: t("archiveHint", { name: theme.name, count: theme.platformsUsing ?? 0 }),
      confirmLabel: t("archive"),
      destructive: true,
    });
    if (ok) archive.mutate(theme._id);
  };

  const columns: DataColumn<ThemeVersion>[] = [
    {
      key: "version",
      label: t("col.version"),
      primary: true,
      render: (row) => (
        <button
          type="button"
          onClick={() => setViewing(row)}
          className="rounded font-semibold tabular-nums underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          dir="ltr"
        >
          {versionLabel(row)}
        </button>
      ),
    },
    {
      key: "layout",
      label: t("col.layout"),
      render: (row) => (
        <LtrText className="text-muted-foreground">
          {row.layoutKey}@{row.layoutVersion}
        </LtrText>
      ),
    },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <Badge variant={STATUS_BADGE[row.status] ?? "muted"}>
          {row.status === "PUBLISHED" && <BadgeDot />}
          {t(`status.${row.status}`)}
        </Badge>
      ),
    },
    { key: "widgets", label: t("col.widgets"), render: (row) => <span className="tabular-nums">{format.number(row.widgetCatalog.length)}</span> },
    { key: "pages", label: t("col.pages"), render: (row) => <span className="tabular-nums">{format.number(row.pages.length)}</span> },
    { key: "platforms", label: t("col.platforms"), render: (row) => <span className="font-medium tabular-nums">{format.number(row.platformsUsing ?? 0)}</span> },
    { key: "publishedAt", label: t("col.publishedAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.publishedAt)}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t("versionActions", { version: versionLabel(row) })}
            className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
          >
            <IconDots className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {row.status !== "ARCHIVED" && (
              <DropdownMenuItem onClick={() => setPreviewing(row)}>
                <IconExternalLink />
                {t("preview.action")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setViewing(row)}>
              <IconEye />
              {t("viewContent")}
            </DropdownMenuItem>
            {canWrite && row.status === "DRAFT" && (
              <DropdownMenuItem onClick={() => publish(row)}>
                <IconRocket />
                {t("publish")}
              </DropdownMenuItem>
            )}
            {canWrite && theme.status !== "ARCHIVED" && (
              <DropdownMenuItem onClick={() => setCloning(row)}>
                <IconCopy />
                {t("clone.action")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
            {theme.name}
            <Badge variant={STATUS_BADGE[theme.status] ?? "muted"}>{t(`status.${theme.status}`)}</Badge>
            {theme.isDefault && <Badge variant="default">{t("default")}</Badge>}
            {theme.hidden && <Badge variant="warning">{t("hidden")}</Badge>}
          </h1>
          <p className="text-sm text-muted-foreground">
            <LtrText>{theme.key}</LtrText>
          </p>
          {theme.description && <p className="max-w-2xl text-sm text-muted-foreground">{theme.description}</p>}
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setEditing(theme)}>
              <IconPencil data-icon="inline-start" />
              {t("edit")}
            </Button>
            {!theme.isDefault && !theme.hidden && theme.status === "PUBLISHED" && theme.latestVersion && (
              <Button variant="secondary" disabled={setDefault.isPending} onClick={makeDefault}>
                <IconStar data-icon="inline-start" />
                {t("makeDefault")}
              </Button>
            )}
            {!theme.isDefault && theme.status === "PUBLISHED" && (
              <Button variant="outline" disabled={setHidden.isPending} onClick={toggleHidden}>
                {theme.hidden ? <IconEye data-icon="inline-start" /> : <IconEyeOff data-icon="inline-start" />}
                {t(theme.hidden ? "show" : "hide")}
              </Button>
            )}
            {!theme.isDefault && theme.status !== "ARCHIVED" && (
              <Button variant="destructive" disabled={archive.isPending} onClick={remove}>
                <IconArchive data-icon="inline-start" />
                {t("archive")}
              </Button>
            )}
          </div>
        )}
      </header>

      {actionError && <p className="text-sm text-destructive">{actionError.message}</p>}

      <div className="grid gap-4 xl:grid-cols-3">
        <ThemeCover theme={theme} editable={canWrite && theme.status !== "ARCHIVED"} />

      <section className="grid content-start gap-4 sm:grid-cols-2 xl:col-span-2">
        <StatCard label={t("stat.platforms")} value={format.number(theme.platformsUsing ?? 0)} hint={t("stat.platformsHint")} icon={IconSchool} />
        <StatCard label={t("stat.installs")} value={format.number(theme.installsCount)} hint={t("stat.installsHint")} icon={IconDownload} />
        <StatCard
          label={t("stat.rating")}
          value={theme.ratingCount ? format.number(theme.ratingAverage, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—"}
          hint={t("stat.ratingHint", { count: theme.ratingCount })}
          icon={IconStar}
        />
        <StatCard label={t("stat.versions")} value={format.number(versions.length)} hint={t("stat.versionsHint", { count: published })} icon={IconStack2} />
        <StatCard
          label={t("stat.latest")}
          value={latest ? <span dir="ltr">{versionLabel(latest)}</span> : "—"}
          hint={latest ? t(`status.${latest.status}`) : t("noVersion")}
          icon={IconRocket}
        />
      </section>
      </div>

      <ListCard toolbar={<h2 className="text-base font-semibold">{t("versions")}</h2>}>
        <DataTable
          columns={columns}
          data={versions}
          rowKey={(row) => row._id}
          isFetching={detail.isFetching}
          dimRow={(row) => row.status === "ARCHIVED"}
          caption={t("versions")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconStack2} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("noVersionsTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("noVersionsHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <ThemeReviews themeId={theme._id} average={theme.ratingAverage} count={theme.ratingCount} canWrite={canWrite} />

      <ThemeDialog target={editing} onClose={() => setEditing(null)} />
      <VersionSheet version={viewing} onClose={() => setViewing(null)} />
      <PreviewVersionDialog version={previewing} onClose={() => setPreviewing(null)} />
      <CloneVersionDialog themeId={theme._id} latest={latest} source={cloning} onClose={() => setCloning(null)} />
    </div>
  );
}
