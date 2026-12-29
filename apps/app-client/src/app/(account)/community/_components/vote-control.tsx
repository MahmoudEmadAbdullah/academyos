"use client";

import { useTranslations } from "next-intl";
import { IconArrowBigDown, IconArrowBigDownFilled, IconArrowBigUp, IconArrowBigUpFilled } from "@easy-edu/icons";
import { cn } from "cn";

export function VoteControl({
  score,
  myVote,
  disabled,
  canDownvote,
  busy,
  orientation = "vertical",
  onVote,
}: {
  score: number;
  myVote: number;
  disabled?: boolean;
  canDownvote: boolean;
  busy?: boolean;
  orientation?: "vertical" | "horizontal";
  onVote: (value: number) => void;
}) {
  const t = useTranslations("community.vote");
  const up = myVote === 1;
  const down = myVote === -1;
  const UpIcon = up ? IconArrowBigUpFilled : IconArrowBigUp;
  const DownIcon = down ? IconArrowBigDownFilled : IconArrowBigDown;
  const button =
    "grid size-8 place-items-center rounded-lg outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div
      className={cn("flex shrink-0 items-center", orientation === "vertical" ? "flex-col gap-0.5" : "gap-1 rounded-xl border bg-card p-0.5")}
      aria-busy={busy || undefined}
    >
      <button
        type="button"
        disabled={disabled || busy}
        aria-pressed={up}
        aria-label={t("up")}
        title={disabled ? t("own") : t("up")}
        onClick={() => onVote(up ? 0 : 1)}
        className={cn(button, up ? "text-primary" : "text-icon hover:bg-accent hover:text-primary")}
      >
        <UpIcon className="size-5" />
      </button>
      <span className={cn("min-w-6 text-center text-sm font-semibold tabular-nums", up && "text-primary", down && "text-destructive")} aria-label={t("score", { score })}>
        {score}
      </span>
      <button
        type="button"
        disabled={disabled || busy || (!canDownvote && !down)}
        aria-pressed={down}
        aria-label={t("down")}
        title={disabled ? t("own") : canDownvote ? t("down") : t("downLocked")}
        onClick={() => onVote(down ? 0 : -1)}
        className={cn(button, down ? "text-destructive" : "text-icon hover:bg-accent hover:text-destructive")}
      >
        <DownIcon className="size-5" />
      </button>
    </div>
  );
}
