"use client";

import { useState } from "react";
import { cn } from "cn";

const SIZES = {
  sm: "size-7 rounded-lg text-xs",
  md: "size-10 rounded-xl text-base",
  lg: "size-12 rounded-2xl text-lg",
} as const;

export function ProviderMark({
  color,
  mark,
  logo,
  size = "md",
  className,
}: {
  color: string;
  mark: string;
  logo?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (logo && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo}
        alt=""
        aria-hidden
        onError={() => setFailed(true)}
        className={cn("shrink-0 bg-white object-cover shadow-sm ring-1 ring-black/5", SIZES[size], className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center font-bold text-white shadow-sm ring-1 ring-black/5 ring-inset",
        SIZES[size],
        className,
      )}
      style={{ background: `linear-gradient(140deg, ${color}, color-mix(in oklch, ${color}, black 28%))` }}
    >
      {mark}
    </span>
  );
}
