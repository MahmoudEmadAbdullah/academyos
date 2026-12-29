"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { IconUpload } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

export function UploadButton({
  onFile,
  pending,
  disabled,
  variant = "default",
  className,
}: {
  onFile: (file?: File) => void;
  pending?: boolean;
  disabled?: boolean;
  variant?: "default" | "outline";
  className?: string;
}) {
  const t = useTranslations("media");
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (input.current) input.current.value = "";
          onFile(file);
        }}
      />

      <Button
        variant={variant}
        className={className}
        disabled={disabled || pending}
        onClick={() => input.current?.click()}
      >
        {pending ? <Spinner className="size-3.5" /> : <IconUpload className="size-3.5" />}
        {t("upload")}
      </Button>
    </>
  );
}
