"use client";

import { IconStar, IconStarFilled } from "@easy-edu/icons";
import { cn } from "cn";

const STARS = [1, 2, 3, 4, 5];

export function Stars({ value, className }: { value: number; className?: string }) {
  const filled = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden="true">
      {STARS.map((star) =>
        star <= filled ? <IconStarFilled key={star} className="size-[1em] text-star" /> : <IconStar key={star} className="size-[1em] text-muted-foreground/40" />,
      )}
    </span>
  );
}

export function StarInput({ value, onChange, label, starLabel, disabled }: { value: number; onChange: (value: number) => void; label: string; starLabel: (count: number) => string; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={starLabel(star)}
          disabled={disabled}
          onClick={() => onChange(star)}
          className="rounded-md p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
        >
          {star <= value ? <IconStarFilled className="size-7 text-star" /> : <IconStar className="size-7 text-muted-foreground/40" />}
        </button>
      ))}
    </div>
  );
}
