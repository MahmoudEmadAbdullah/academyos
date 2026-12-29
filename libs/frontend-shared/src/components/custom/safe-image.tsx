"use client";

import { useCallback, useState } from "react";
import { cn } from "cn";

export function SafeImage({
  src,
  alt,
  fallback,
  className,
  imgClassName,
}: {
  src?: string | null;
  alt: string;
  fallback: React.ReactNode;
  className?: string;
  imgClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const usable =
    Boolean(src) && !/\/(undefined|null)$/.test(src ?? "") && src !== "";

  const failed = usable && failedSrc === src;

  const captureRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth === 0) setFailedSrc(src ?? null);
    },
    [src],
  );

  if (!usable || failed) {
    return (
      <span
        className={cn("flex items-center justify-center overflow-hidden", className)}
        aria-label={alt || undefined}
        role={alt ? "img" : undefined}
      >
        {fallback}
      </span>
    );
  }

  return (
    <span className={cn("block overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={captureRef}
        src={src as string}
        alt={alt}
        loading="lazy"
        onError={() => setFailedSrc(src ?? null)}
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth === 0) setFailedSrc(src ?? null);
        }}
        className={cn("size-full object-cover", imgClassName)}
      />
    </span>
  );
}
