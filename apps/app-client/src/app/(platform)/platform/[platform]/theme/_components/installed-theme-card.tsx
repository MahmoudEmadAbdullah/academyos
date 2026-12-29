"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconRefresh,
  IconCircleCheckFilled,
  IconDots,
  IconEye,
  IconPencil,
  IconTrash,
  IconUpload,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import type { InstalledTheme } from "@/lib/types/platforms";

interface Props {
  item: InstalledTheme;
  variant: "live" | "copy";
  busy: boolean;
  onCustomize: () => void;
  onPreview: () => void;
  onPublish: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onUpgrade: () => void;
}

export function InstalledThemeCard({
  item,
  variant,
  busy,
  onCustomize,
  onPreview,
  onPublish,
  onRename,
  onDelete,
  onUpgrade,
}: Props) {
  const t = useTranslations("theme");
  const date = useDateFormat();
  const [renaming, setRenaming] = useState(false);
  const live = variant === "live";

  const actions = (floating: boolean) => (
    <Actions
      live={live}
      busy={busy}
      floating={floating}
      onPublish={onPublish}
      onRename={() => setRenaming(true)}
      onDelete={onDelete}
    />
  );

  const details = (
    <div className="min-w-0 space-y-1.5">
      {renaming ? (
        <RenameField
          initial={item.name}
          onCancel={() => setRenaming(false)}
          onSave={(name) => {
            setRenaming(false);
            if (name !== item.name) onRename(name);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={cn("truncate font-semibold tracking-tight", live && "text-lg")}>
            {item.name}
          </h3>
          {live && (
            <Badge variant="success">
              <IconCircleCheckFilled />
              {t("liveNow")}
            </Badge>
          )}
        </div>
      )}

      <p className="truncate text-xs text-muted-foreground">
        {t("copyOf", { theme: item.themeName })}
        {" · "}
        <span className="font-mono" dir="ltr">
          {item.semver}
        </span>
      </p>

      <p className="truncate text-xs text-muted-foreground">
        {t("installedAgo", { date: date.long(item.createdAt) })}
      </p>

      {item.latestSemver && (
        <button
          type="button"
          disabled={busy}
          onClick={onUpgrade}
          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
        >
          <IconRefresh className="size-3" />
          {t("updateBadge", { version: item.latestSemver })}
        </button>
      )}
    </div>
  );

  if (live) {
    return (
      <Card className="max-w-4xl overflow-hidden border-primary/40 p-0 ring-1 ring-primary/15">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:gap-5">
          <Thumbnail
            item={item}
            className="rounded-lg border sm:w-72 sm:shrink-0"
          />

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {details}

            <div className="mt-auto flex flex-wrap items-center gap-2">
              <Button onClick={onCustomize} className="min-w-28">
                <IconPencil className="size-4" />
                {t("customize")}
              </Button>
              <Button variant="outline" onClick={onPreview}>
                <IconEye className="size-4" />
                {t("previewStore")}
              </Button>
              {actions(false)}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden p-0 transition-shadow hover:shadow-md">
      <div className="relative border-b">
        <Thumbnail item={item} />
        <div className="absolute end-2.5 top-2.5">{actions(true)}</div>
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-background/60">
            <Spinner className="size-5" />
          </div>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-3.5 p-4">
        {details}

        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button size="sm" onClick={onCustomize}>
            <IconPencil className="size-3.5" />
            {t("customize")}
          </Button>
          <Button size="sm" variant="outline" onClick={onPreview}>
            <IconEye className="size-3.5" />
            {t("previewCopy")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Actions({
  live,
  busy,
  floating,
  onPublish,
  onRename,
  onDelete,
}: {
  live: boolean;
  busy: boolean;
  floating: boolean;
  onPublish: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("theme");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("moreActions")}
        disabled={busy}
        className={cn(
          "grid shrink-0 place-items-center rounded-full border text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
          floating
            ? "size-8 border-transparent bg-background/95 shadow-sm hover:bg-background aria-expanded:bg-background"
            : "size-9 bg-background hover:bg-muted aria-expanded:bg-muted",
        )}
      >
        <IconDots className="size-5" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {!live && (
          <DropdownMenuItem onClick={onPublish}>
            <IconUpload className="size-4" />
            {t("publishCopy")}
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={onRename}>
          <IconPencil className="size-4" />
          {t("renameCopy")}
        </DropdownMenuItem>

        {!live && (
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <IconTrash className="size-4" />
            {t("deleteCopy")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RenameField({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("theme");
  const [value, setValue] = useState(initial);

  const commit = () => {
    const name = value.trim();
    if (name) onSave(name);
    else onCancel();
  };

  return (
    <div className="flex items-center gap-1.5">
      <Input
        autoFocus
        value={value}
        maxLength={60}
        aria-label={t("renameTitle")}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") onCancel();
        }}
        className="h-8 w-44 text-sm"
      />
    </div>
  );
}

function Thumbnail({ item, className }: { item: InstalledTheme; className?: string }) {
  return (
    <SafeImage
      src={item.previewUrl}
      alt={item.name}
      className={cn(
        "group/preview aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-primary/15 to-primary/5",
        className,
      )}
      imgClassName="size-full object-cover object-top transition-[object-position] duration-[6000ms] ease-in-out group-hover/preview:object-bottom motion-reduce:transition-none"
      fallback={
        <span className="text-2xl font-bold text-primary/40">{item.themeName.charAt(0)}</span>
      }
    />
  );
}
