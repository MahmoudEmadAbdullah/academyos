"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconCloudUpload } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

export function MediaDropzone({
  onFiles,
  uploading,
  progress,
}: {
  onFiles: (files: File[]) => void;
  uploading: boolean;
  progress: { done: number; total: number } | null;
}) {
  const t = useTranslations("media");
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [over, setOver] = useState(false);

  const take = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(files);
  };

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        depth.current += 1;
        setOver(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        if (!uploading) take(event.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
        over ? "border-primary bg-primary/[0.06]" : "border-border bg-card/40",
      )}
    >
      {uploading ? (
        <Spinner className="size-9" />
      ) : (
        <IconCloudUpload className={cn("size-9 transition-colors", over ? "text-primary" : "text-icon")} aria-hidden="true" />
      )}

      <div className="space-y-1">
        <p className="font-semibold">
          {uploading
            ? progress
              ? t("dropUploadingMany", { done: progress.done + 1, total: progress.total })
              : t("dropUploading")
            : over
              ? t("dropRelease")
              : t("dropTitle")}
        </p>
        <p className="text-xs text-muted-foreground">{t("dropHint")}</p>
      </div>

      <input
        ref={input}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          take(event.target.files);
          if (input.current) input.current.value = "";
        }}
      />
      <Button variant="outline" disabled={uploading} onClick={() => input.current?.click()}>
        {t("dropBrowse")}
      </Button>
    </div>
  );
}
