"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconAlertCircle, IconUpload } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useUploadsEnabled } from "@/hooks/platforms/use-media-usage";
import { ApiError } from "@/lib/apis/graphql-client";

import { useUploadLogo } from "../_hooks/use-platform-settings";

const MAX_SIZE_BYTES = 2 * 1024 * 1024;

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

export function LogoPicker({ name }: { name: string }) {
  const t = useTranslations("platformSettings");
  const router = useRouter();
  const { platform, can } = usePlatform();
  const upload = useUploadLogo();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const uploadsEnabled = useUploadsEnabled();
  const editable =
    (can("PLATFORM_SETTINGS_WRITE") || can("PLATFORM_MEDIA_WRITE")) && uploadsEnabled;

  const onPick = async (file?: File) => {
    setLocalError(null);
    if (!file) return;

    if (!ACCEPTED.includes(file.type)) {
      setLocalError(t("logoType"));
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setLocalError(t("logoSize"));
      return;
    }

    try {
      await upload.mutateAsync(file);
      router.refresh();
    } catch {
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const failure = upload.error;
  const failureMessage =
    failure instanceof ApiError
      ? failure.message
      : failure instanceof Error && failure.message.startsWith("UPLOAD_FAILED")
        ? t("logoUploadFailed")
        : failure
          ? t("saveError")
          : null;

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{t("logoTitle")}</p>

      <SafeImage
        src={platform.logo?.fileUrl}
        alt={name}
        className="aspect-square w-full rounded-2xl border bg-secondary"
        imgClassName="object-contain p-3"
        fallback={
          <span className="text-6xl font-semibold text-primary" aria-hidden>
            {name.trim().charAt(0) || "·"}
          </span>
        }
      />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(event) => onPick(event.target.files?.[0])}
      />

      {editable ? (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={upload.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {upload.isPending ? <Spinner className="size-3.5" /> : <IconUpload className="size-4" />}
          {platform.logo ? t("logoReplace") : t("logoUpload")}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">
          {uploadsEnabled ? t("readOnly") : t("logoUploadsOff")}
        </p>
      )}

      <p className="text-xs text-muted-foreground">{t("logoHint")}</p>

      {(localError || failureMessage) && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{localError ?? failureMessage}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
