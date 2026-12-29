"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { IconPhoto, IconRefresh, IconTrash, IconUpload } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { COVER_MAX_BYTES, COVER_MIMES, type CoverLocale, type Theme, useThemeActions } from "../_hooks/use-themes";

const COVER_MIN_WIDTH = 1200;

async function imageWidth(file: File): Promise<number | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width } = bitmap;
    bitmap.close();
    return width;
  } catch {
    return null;
  }
}

export function ThemeCover({ theme, editable }: { theme: Theme; editable: boolean }) {
  const t = useTranslations("themes.cover");
  const input = useRef<HTMLInputElement>(null);
  const { uploadCover, removeCover } = useThemeActions();
  const [problem, setProblem] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [locale, setLocale] = useState<CoverLocale>("ar");
  const queryClient = useQueryClient();

  const coverUrl = locale === "en" ? theme.coverUrlEn : theme.coverUrl;
  const hasCover = locale === "en" ? theme.hasCoverEn : theme.hasCover;

  const failed = () => {
    setBroken(coverUrl);
    void queryClient.invalidateQueries({ queryKey: ["themes"] });
  };
  const retry = () => {
    setBroken(null);
    setAttempt((value) => value + 1);
  };

  const busy = uploadCover.isPending || removeCover.isPending;
  const failure = problem ?? (uploadCover.error ? t("uploadFailed") : (removeCover.error?.message ?? null));
  const showImage = coverUrl && broken !== coverUrl;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!COVER_MIMES.some((type) => type === file.type)) return setProblem(t("badType"));
    if (file.size > COVER_MAX_BYTES) return setProblem(t("tooLarge"));
    const width = await imageWidth(file);
    if (width !== null && width < COVER_MIN_WIDTH) return setProblem(t("tooNarrow", { width, min: COVER_MIN_WIDTH }));
    setProblem(null);
    uploadCover.mutate({ theme: theme._id, file, locale });
  };

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold">{t("title")}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t("hint")}</p>
      </div>

      <div className="inline-flex rounded-lg border p-0.5" role="group" aria-label={t("language")}>
        {(["ar", "en"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={locale === value}
            onClick={() => {
              setLocale(value);
              setProblem(null);
            }}
            className={cn(
              "rounded-md px-3 py-1 text-sm transition-colors",
              locale === value ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`locale.${value}`)}
          </button>
        ))}
      </div>

      <div className="group/preview relative grid aspect-video place-items-center overflow-hidden rounded-xl border bg-muted/40">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${coverUrl}-${attempt}`} src={coverUrl!} alt={t("alt", { name: theme.name })} className="size-full object-cover object-top transition-[object-position] duration-[6000ms] ease-in-out group-hover/preview:object-bottom motion-reduce:transition-none" onError={failed} />
        ) : (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <IconBadge icon={IconPhoto} size="lg" />
            <p className="max-w-56 text-sm text-muted-foreground">{t(coverUrl ? "broken" : "empty")}</p>
            {coverUrl && (
              <Button variant="outline" size="sm" onClick={retry}>
                <IconRefresh />
                {t("retry")}
              </Button>
            )}
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-background/70" role="status">
            <Spinner />
          </div>
        )}
      </div>

      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={input}
            type="file"
            accept={COVER_MIMES.join(",")}
            className="sr-only"
            aria-label={t("upload")}
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
            <IconUpload data-icon="inline-start" />
            {t(hasCover ? "change" : "upload")}
          </Button>
          {hasCover && (
            <Button variant="outline" disabled={busy} onClick={() => removeCover.mutate({ theme: theme._id, locale })}>
              <IconTrash data-icon="inline-start" />
              {t("remove")}
            </Button>
          )}
        </div>
      )}

      <p className={failure ? "text-xs text-destructive" : "text-xs text-muted-foreground"} role={failure ? "alert" : undefined}>
        {failure ?? t("rules")}
      </p>
      {locale === "en" && !theme.hasCoverEn && <p className="text-xs text-muted-foreground">{t("enFallback")}</p>}
    </section>
  );
}
