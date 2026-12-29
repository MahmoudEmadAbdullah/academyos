"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowLeft,
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconExternalLink,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconDeviceTablet,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { PublishDialog } from "./publish-dialog";
import { platformHref } from "@/lib/utils/platform-path";
import type { ThemePage } from "@/lib/types/platforms";

import type { Device } from "../_utils/devices";
import { DEVICES } from "../_utils/devices";

interface Props {
  platformName: string;
  subdomain: string;
  pages: ThemePage[];
  activePage?: string;
  device: Device;
  live: boolean;
  wide: boolean;
  onWide: (wide: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  dirty: boolean;
  saving: boolean;
  publishing: boolean;
  discarding: boolean;
  previewUrl: string | null;
  onPage: (key: string) => void;
  onDevice: (device: Device) => void;
  onPublish: () => void;
  onDiscard: () => void;
}

const STEP =
  "grid size-9 place-items-center rounded-lg text-foreground/75 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-muted-foreground/35";

export function BuilderTopbar({
  platformName,
  subdomain,
  pages,
  activePage,
  device,
  live,
  wide,
  onWide,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  dirty,
  saving,
  publishing,
  discarding,
  previewUrl,
  onPage,
  onDevice,
  onPublish,
  onDiscard,
}: Props) {
  const t = useTranslations("theme");

  return (
    <header className="relative flex h-[72px] shrink-0 items-center gap-3.5 border-b border-[color-mix(in_oklch,var(--line)_55%,transparent)] bg-card px-5">
      <Link
        href={platformHref(subdomain, "/theme")}
        className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <IconArrowLeft className="size-4 rtl:rotate-180" />
        <span className="hidden sm:inline">{t("backToTheme")}</span>
      </Link>

      <div className="min-w-0">
        <p className="truncate text-[15px] font-semibold leading-tight tracking-tight">{platformName}</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs leading-tight text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              saving ? "animate-pulse bg-muted-foreground" : dirty ? "bg-warning" : "bg-success",
            )}
          />
          <span className="truncate">{saving ? t("saving") : dirty ? t("unpublished") : t("allSaved")}</span>
        </p>
      </div>

      <Badge variant={live ? "success" : "muted"} className="hidden shrink-0 px-2.5 py-1 sm:inline-flex">
        {live && <BadgeDot />}
        {live ? t("liveState") : t("notLiveState")}
      </Badge>

      {pages.length > 1 && (
        <NativeSelect
          aria-label={t("page")}
          className="hidden h-9 w-auto min-w-32 text-sm md:block"
          value={activePage ?? ""}
          onChange={(event) => onPage(event.target.value)}
        >
          {pages.map((page) => (
            <option key={page.key} value={page.key}>
              {page.title}
            </option>
          ))}
        </NativeSelect>
      )}

      <div className="hidden items-center sm:flex">
        <button type="button" disabled={!canUndo} onClick={onUndo} aria-label={t("undo")} title={`${t("undo")} · Ctrl Z`} className={STEP}>
          <IconArrowBackUp className="size-[18px] rtl:-scale-x-100" />
        </button>
        <button type="button" disabled={!canRedo} onClick={onRedo} aria-label={t("redo")} title={`${t("redo")} · Ctrl Shift Z`} className={STEP}>
          <IconArrowForwardUp className="size-[18px] rtl:-scale-x-100" />
        </button>
      </div>

      <div className="absolute start-1/2 top-1/2 hidden -translate-y-1/2 translate-x-1/2 items-center gap-0.5 rounded-xl border bg-muted/60 p-1 lg:flex ltr:-translate-x-1/2">
        {DEVICES.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-label={t(option.labelKey)}
            title={t(option.labelKey)}
            aria-pressed={device === option.id}
            onClick={() => onDevice(option.id)}
            className={cn(
              "grid size-8 place-items-center rounded-lg transition-colors [&_svg]:size-4",
              device === option.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.id === "desktop" && <IconDeviceDesktop className="size-4" />}
            {option.id === "tablet" && <IconDeviceTablet className="size-4" />}
            {option.id === "mobile" && <IconDeviceMobile className="size-4" />}
          </button>
        ))}

        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
        <button
          type="button"
          aria-label={wide ? t("collapsePreview") : t("expandPreview")}
          title={wide ? t("collapsePreview") : t("expandPreview")}
          aria-pressed={wide}
          onClick={() => onWide(!wide)}
          className={cn(
            "grid size-8 place-items-center rounded-lg transition-colors [&_svg]:size-4",
            wide ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {wide ? <IconArrowsMinimize /> : <IconArrowsMaximize />}
        </button>
      </div>

      <div className="ms-auto flex shrink-0 items-center gap-1.5">
        {previewUrl && (
          <Button
            variant="outline"
            className="h-9 gap-2 px-3.5 text-sm"
            nativeButton={false}
            render={<a href={previewUrl} target="_blank" rel="noreferrer" />}
          >
            <IconExternalLink className="size-4" />
            <span className="hidden md:inline">{t("openPreview")}</span>
          </Button>
        )}

        <Button variant="ghost" className="h-9 px-3 text-sm" disabled={!dirty || discarding} onClick={onDiscard}>
          {t("discard")}
        </Button>

        <PublishDialog
          pages={pages}
          disabled={!dirty}
          publishing={publishing}
          onPublish={onPublish}
        />
      </div>
    </header>
  );
}
