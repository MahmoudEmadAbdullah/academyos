"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconAlertCircle as AlertCircle,
  IconDots as Dots,
  IconEye as Eye,
  IconInfoCircle as Info,
  IconLanguage as Languages,
  IconPlus as Plus,
  IconStar as Star,
  IconTrash as Trash2,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@academyos/frontend-shared/components/ui/tooltip";
import { useLanguages } from "@/hooks/metadata/use-languages";
import { ApiError } from "@/lib/apis/graphql-client";
import type { PlatformLanguage } from "@/lib/types/platforms";
import { platformHref } from "@/lib/utils/platform-path";

import {
  useAddPlatformLanguage,
  usePlatformLanguages,
  useRemovePlatformLanguage,
  useSetDefaultLanguage,
  useTogglePlatformLanguage,
} from "../_hooks/use-platform-settings";
import { SettingsHero } from "./settings-hero";

export function LanguagesSection() {
  const t = useTranslations("platformSettings");
  const { can, subdomain } = usePlatform();

  const editable = can("PLATFORM_LANGUAGES_WRITE");
  const platformLanguages = usePlatformLanguages();
  const catalog = useLanguages();

  const add = useAddPlatformLanguage();
  const toggle = useTogglePlatformLanguage();
  const setDefault = useSetDefaultLanguage();
  const remove = useRemovePlatformLanguage();

  const [adding, setAdding] = useState(false);
  const [choice, setChoice] = useState("");

  const busy =
    add.isPending || toggle.isPending || setDefault.isPending || remove.isPending;

  const installed = platformLanguages.data ?? [];
  const installedIds = new Set(installed.map((item) => item.language._id));
  const available = (catalog.data ?? []).filter(
    (language) => language.active && !installedIds.has(language._id) && ["ar", "en"].includes(language.code),
  );

  const failure = add.error ?? toggle.error ?? setDefault.error ?? remove.error;

  const run = async (action: Promise<unknown>) => {
    try {
      await action;
      await platformLanguages.refetch();
      return true;
    } catch {
      return false;
    }
  };

  const openAdd = () => {
    setChoice("");
    setAdding(true);
  };

  const confirmAdd = async () => {
    if (!choice) return;
    if (await run(add.mutateAsync({ language: choice }))) setAdding(false);
  };

  const toggling = toggle.isPending ? toggle.variables?.platformLanguage : undefined;

  const columns: DataColumn<PlatformLanguage>[] = [
    {
      key: "language",
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Languages className="size-4" />
          {t("colLanguage")}
        </span>
      ),
      primary: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <span
            dir="ltr"
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg text-xs font-semibold",
              item.isDefault
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {item.language.code.toUpperCase()}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate font-medium">{item.language.nativeName}</span>
              {item.isDefault && (
                <Badge variant="warning" bordered>
                  <Star className="fill-current" />
                  {t("defaultLanguage")}
                </Badge>
              )}
              {item.language.rtl && (
                <Badge variant="muted" bordered>
                  RTL
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              <LtrText>{item.locale}</LtrText>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      label: t("colStatus"),
      render: (item) => {
        const locked = item.isDefault || !editable;

        return (
          <label className="inline-flex items-center gap-2">
            <Switch
              checked={item.published}
              disabled={locked || busy}
              onCheckedChange={(published) =>
                run(toggle.mutateAsync({ platformLanguage: item._id, published }))
              }
              aria-label={item.language.nativeName}
            />
            <span className={cn(!item.published && "text-muted-foreground")}>
              {item.published ? t("published") : t("unpublished")}
            </span>
            {toggling === item._id && <Spinner className="size-3.5 text-muted-foreground" />}
          </label>
        );
      },
    },
    {
      key: "actions",
      label: <span className="sr-only">{t("colActions")}</span>,
      actions: true,
      align: "end",
      render: (item) => {
        if (!editable) return null;

        if (item.isDefault) {
          return (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    tabIndex={0}
                    aria-label={t("defaultLocked")}
                    className="inline-grid size-8 place-items-center rounded-md text-muted-foreground"
                  />
                }
              >
                <Info className="size-4" />
              </TooltipTrigger>
              <TooltipContent>{t("defaultLocked")}</TooltipContent>
            </Tooltip>
          );
        }

        return (
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={busy}
              aria-label={t("colActions")}
              className="inline-grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
            >
              <Dots className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem onClick={() => run(setDefault.mutateAsync(item._id))}>
                <Star />
                {t("makeDefault")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => run(remove.mutateAsync(item._id))}
              >
                <Trash2 />
                {t("remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <SettingsHero
        title={t("languagesTitle")}
        description={t("languagesSubtitle")}
        stats={[
          {
            key: "installed",
            icon: Languages,
            label: t("statInstalled"),
            value: installed.length,
          },
          {
            key: "published",
            icon: Eye,
            tone: "success",
            label: t("statPublished"),
            value: installed.filter((item) => item.published).length,
          },
        ]}
        action={
          <div className="flex flex-wrap gap-2">
            {installed.some((item) => !item.isDefault) && (
              <Button variant="outline" nativeButton={false} render={<Link href={platformHref(subdomain, "/settings/translations")} />}>
                <Languages className="size-4" />
                {t("translateContent")}
              </Button>
            )}
            {editable && (
              <Button onClick={openAdd} disabled={catalog.isPending || available.length === 0}>
                <Plus className="size-4" />
                {t("addLanguageButton")}
              </Button>
            )}
          </div>
        }
      />

      {failure && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>
            {failure instanceof ApiError ? failure.message : t("saveError")}
          </AlertDescription>
        </Alert>
      )}

      <DataTable
        data={installed}
        columns={columns}
        rowKey={(item) => item._id}
        isLoading={platformLanguages.isPending}
        isFetching={platformLanguages.isFetching}
        error={platformLanguages.error}
        errorMessage={t("languagesError")}
        onRetry={() => platformLanguages.refetch()}
        caption={t("languagesTitle")}
        dimRow={(item) => !item.published}
        skeletonRows={2}
      />

      {!editable && <p className="text-xs text-muted-foreground">{t("readOnly")}</p>}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addLanguageButton")}</DialogTitle>
            <DialogDescription>{t("addLanguageHint")}</DialogDescription>
          </DialogHeader>

          <NativeSelect
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            aria-label={t("addLanguage")}
            className="h-10"
          >
            <option value="">{t("addLanguage")}</option>
            {available.map((language) => (
              <option key={language._id} value={language._id}>
                {language.nativeName}
              </option>
            ))}
          </NativeSelect>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={confirmAdd} disabled={!choice || add.isPending}>
              {add.isPending ? <Spinner className="size-3.5" /> : <Plus className="size-4" />}
              {t("add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
