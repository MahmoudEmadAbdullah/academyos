"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPhoto, IconSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";

import { UploadButton } from "./upload-button";

export function MediaEmpty({
  filtering,
  onClear,
  canUpload,
  onFile,
  uploading,
}: {
  filtering: boolean;
  onClear: () => void;
  canUpload: boolean;
  onFile: (file?: File) => void;
  uploading: boolean;
}) {
  const t = useTranslations("media");
  const [dragging, setDragging] = useState(false);

  if (filtering) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <IconSearch className="size-9 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">{t("noResults")}</p>
          <Button variant="outline" size="sm" onClick={onClear}>
            {t("clearFilters")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      onDragOver={(event) => {
        if (!canUpload) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        if (!canUpload) return;
        event.preventDefault();
        setDragging(false);
        onFile(event.dataTransfer.files?.[0]);
      }}
      className={cn(
        "flex flex-col items-center gap-4 rounded-xl px-6 py-16 text-center transition-colors",
        canUpload ? "border-2 border-dashed" : "border border-border/60",
        dragging ? "border-primary bg-primary/5" : "border-border",
      )}
    >
      <IconPhoto className="size-9 text-icon" aria-hidden="true" />

      <div className="space-y-1">
        <p className="font-medium">{t("emptyTitle")}</p>
        {canUpload && (
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        )}
      </div>

      {canUpload && <UploadButton onFile={onFile} pending={uploading} />}
    </div>
  );
}
