"use client";

import { useRef, useState } from "react";
import { IconCamera } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import type { AuthUser } from "@/lib/types/auth";

import { AVATAR_MAX_BYTES, AVATAR_TYPES, useUploadAvatar } from "../_hooks/use-account";

export function AvatarUpload({ user }: { user: AuthUser }) {
  const t = useTranslations("profile");
  const upload = useUploadAvatar();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const onPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!AVATAR_TYPES.some((type) => type === file.type)) return setProblem(t("avatarType"));
    if (file.size > AVATAR_MAX_BYTES) return setProblem(t("avatarSize"));

    setProblem(null);
    upload.mutate(file, { onError: () => setProblem(t("avatarFailed")) });
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={upload.isPending}
        aria-label={t("avatarChange")}
        title={t("avatarChange")}
        className="group relative rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait"
      >
        <UserAvatar name={user.fullname} src={user.avatarUrl} className="size-14" />
        <span className="absolute -bottom-0.5 -end-0.5 grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground transition-transform group-hover:scale-110">
          {upload.isPending ? <Spinner className="size-3" /> : <IconCamera className="size-3.5" aria-hidden="true" />}
        </span>
      </button>

      <input
        ref={input}
        type="file"
        accept={AVATAR_TYPES.join(",")}
        onChange={onPick}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      {problem && (
        <p role="alert" className="max-w-40 text-center text-[11px] leading-snug text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
