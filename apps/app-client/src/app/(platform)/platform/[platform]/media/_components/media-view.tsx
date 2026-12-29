"use client";

import { useTranslations } from "next-intl";
import { IconCloudOff, IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";

import { useMedia } from "../_hooks/use-media";
import { MediaDetails } from "./_custom/media-details";
import { MediaDropzone } from "./_custom/media-dropzone";
import { MediaEmpty } from "./_custom/media-empty";
import { MediaGrid } from "./_custom/media-grid";
import { MediaSearch } from "./_custom/media-search";

export function MediaView() {
  const t = useTranslations("media");
  const media = useMedia();

  return (
    <div className="flex flex-col gap-4">
      {media.canUpload && (
        <MediaDropzone onFiles={media.uploadFiles} uploading={media.uploading} progress={media.uploadProgress} />
      )}

      <MediaSearch
        search={media.search}
        onSearchChange={media.setSearch}
        kind={media.kind}
        onKindChange={media.setKind}
        tabs={media.tabs}
        chips={media.chips}
        onClearChip={media.clearChip}
        onClearAll={media.clearAll}
        pending={media.isFetching}
        canUpload={false}
        onFile={media.uploadFile}
        uploading={media.uploading}
      />

      {media.uploadsOff && (
        <Alert variant="warning">
          <IconCloudOff />
          <AlertTitle>{t("uploadsOffTitle")}</AlertTitle>
          <AlertDescription className="text-muted-foreground">
            {t("uploadsOffHint")}
          </AlertDescription>
        </Alert>
      )}

      {media.failureMessage && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{media.failureMessage}</AlertDescription>
        </Alert>
      )}

      <MediaGrid
        items={media.items}
        pagination={media.pagination}
        isPending={media.isPending}
        isFetching={media.isFetching}
        error={media.error}
        onRetry={media.refresh}
        onPageChange={media.setPage}
        onPageSizeChange={media.setPageSize}
        onOpen={media.setSelected}
        onDelete={media.deleteItem}
        editable={media.editable}
        deleting={media.deleting}
        emptyState={
          <MediaEmpty
            filtering={media.filtering}
            onClear={media.clearAll}
            canUpload={media.canUpload}
            onFile={media.uploadFile}
            uploading={media.uploading}
          />
        }
      />

      {media.selected && (
        <MediaDetails
          media={media.selected}
          editable={media.editable}
          deleting={media.deleting}
          onClose={() => media.setSelected(null)}
          onSaved={async () => {
            await media.refresh();
            media.setSelected(null);
          }}
          onDelete={media.deleteSelected}
        />
      )}
    </div>
  );
}
