"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { IconArchive, IconDots, IconPalette, IconPencil, IconPlus, IconStar, IconStarFilled } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { STATUS_BADGE, THEME_STATUSES, type Theme, type ThemeStatus, useThemeActions, useThemes, versionLabel } from "../_hooks/use-themes";
import { ThemeDialog } from "./theme-dialog";

export function ThemesView() {
  const t = useTranslations("themes");
  const format = useFormatter();
  const date = useDateFormat();
  const confirm = useConfirm();
  const router = useRouter();
  const { can } = useAdmin();

  const [status, setStatus] = useState<ThemeStatus | null>(null);
  const [dialog, setDialog] = useState<Theme | "new" | null>(null);

  const themes = useThemes();
  const { setDefault, archive } = useThemeActions();
  const canWrite = can("THEMES_WRITE");
  const all = themes.data ?? [];
  const rows = status ? all.filter((theme) => theme.status === status) : all;
  const count = (value: ThemeStatus) => all.filter((theme) => theme.status === value).length;
  const actionError = setDefault.error ?? archive.error;

  const makeDefault = async (theme: Theme) => {
    const ok = await confirm({ title: t("defaultTitle"), description: t("defaultHint", { name: theme.name }), confirmLabel: t("makeDefault") });
    if (ok) setDefault.mutate(theme._id);
  };

  const remove = async (theme: Theme) => {
    const ok = await confirm({
      title: t("archiveTitle"),
      description: t("archiveHint", { name: theme.name, count: theme.platformsUsing ?? 0 }),
      confirmLabel: t("archive"),
      destructive: true,
    });
    if (ok) archive.mutate(theme._id);
  };

  const columns: DataColumn<Theme>[] = [
    {
      key: "theme",
      label: t("col.theme"),
      primary: true,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-16 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted/40">
            {row.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.coverUrl} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <IconPalette className="size-4 text-muted-foreground" aria-hidden="true" />
            )}
          </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            <Link href={`/themes/${row._id}`} className="truncate rounded underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
              {row.name}
            </Link>
            {row.isDefault && <Badge variant="default">{t("default")}</Badge>}
            {row.hidden && <Badge variant="warning">{t("hidden")}</Badge>}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            <LtrText>{row.key}</LtrText>
          </p>
        </div>
        </div>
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
    {
      key: "version",
      label: t("col.latest"),
      render: (row) =>
        row.latestVersion ? (
          <div>
            <p className="font-medium">
              <LtrText numeric>{versionLabel(row.latestVersion)}</LtrText>
            </p>
            <p className="text-xs text-muted-foreground">
              <LtrText>
                {row.latestVersion.layoutKey}@{row.latestVersion.layoutVersion}
              </LtrText>
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground">{t("noVersion")}</span>
        ),
    },
    { key: "platforms", label: t("col.platforms"), render: (row) => <span className="font-medium tabular-nums">{format.number(row.platformsUsing ?? 0)}</span> },
    { key: "installs", label: t("col.installs"), render: (row) => <span className="tabular-nums">{format.number(row.installsCount)}</span> },
    {
      key: "rating",
      label: t("col.rating"),
      render: (row) =>
        row.ratingCount ? (
          <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
            <IconStarFilled className="size-4 text-star" aria-hidden="true" />
            <span className="font-medium">{format.number(row.ratingAverage, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
            <span className="text-muted-foreground">({format.number(row.ratingCount)})</span>
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    { key: "createdAt", label: t("col.createdAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.createdAt)}</span> },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: Theme) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { name: row.name })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  <DropdownMenuItem onClick={() => setDialog(row)}>
                    <IconPencil />
                    {t("edit")}
                  </DropdownMenuItem>
                  {!row.isDefault && !row.hidden && row.status === "PUBLISHED" && row.latestVersion && (
                    <DropdownMenuItem onClick={() => makeDefault(row)}>
                      <IconStar />
                      {t("makeDefault")}
                    </DropdownMenuItem>
                  )}
                  {!row.isDefault && row.status !== "ARCHIVED" && (
                    <DropdownMenuItem variant="destructive" onClick={() => remove(row)}>
                      <IconArchive />
                      {t("archive")}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <ListCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
              {([null, ...THEME_STATUSES] as const).map((option) => (
                <button
                  key={option ?? "all"}
                  type="button"
                  aria-pressed={status === option}
                  onClick={() => setStatus(option)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    status === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option ? t(`status.${option}`) : t("all")}
                  {themes.data && (
                    <span className={cn("rounded-full px-1.5 text-xs tabular-nums", status === option ? "bg-white/20" : "bg-muted")}>
                      {option ? count(option) : all.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {canWrite && (
              <Button size="lg" className="h-11" onClick={() => setDialog("new")}>
                <IconPlus data-icon="inline-start" />
                {t("add")}
              </Button>
            )}
          </>
        }
      >
        {actionError && <p className="text-sm text-destructive">{actionError.message}</p>}

        <DataTable
          columns={columns}
          data={rows}
          rowKey={(row) => row._id}
          isLoading={themes.isPending}
          isFetching={themes.isFetching}
          error={themes.error}
          onRetry={() => themes.refetch()}
          dimRow={(row) => row.status === "ARCHIVED"}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconPalette} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{status ? t("emptyFiltered") : t("emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <ThemeDialog target={dialog} onClose={() => setDialog(null)} onCreated={(id) => router.push(`/themes/${id}`)} />
    </div>
  );
}
