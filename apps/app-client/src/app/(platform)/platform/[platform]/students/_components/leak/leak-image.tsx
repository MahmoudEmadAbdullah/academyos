"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconContrast2, IconPhotoSearch, IconShieldLock, IconSun, IconX, IconZoomIn } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";

export function LeakImage() {
  const t = useTranslations("leak");
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(2);
  const [contrast, setContrast] = useState(1.6);
  const [brightness, setBrightness] = useState(1);
  const [invert, setInvert] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const load = (file: File | undefined | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUrl(URL.createObjectURL(file));
    setOffset({ x: 0, y: 0 });
    setZoom(2);
  };

  if (!url) {
    return (
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          load(event.dataTransfer.files[0]);
        }}
        onPaste={(event) => load(event.clipboardData.files[0])}
        className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-10 text-center"
      >
        <IconPhotoSearch className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-medium">{t("imageTitle")}</p>
          <p className="max-w-sm text-xs text-muted-foreground">{t("imageHint")}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
          {t("imagePick")}
        </Button>
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <IconShieldLock className="size-3.5" aria-hidden="true" />
          {t("imageLocal")}
        </p>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={(event) => load(event.target.files?.[0])} />
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-3">
      <div
        className="relative h-72 cursor-grab overflow-hidden rounded-xl bg-black active:cursor-grabbing"
        onPointerDown={(event) => {
          drag.current = { x: event.clientX - offset.x, y: event.clientY - offset.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (drag.current) setOffset({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y });
        }}
        onPointerUp={() => (drag.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={t("imageAlt")}
          draggable={false}
          className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
          style={{
            width: "100%",
            transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            filter: `grayscale(1) contrast(${contrast}) brightness(${brightness}) invert(${invert ? 1 : 0})`,
          }}
        />
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          aria-label={t("imageRemove")}
          className="absolute end-2 top-2"
          onClick={() => setUrl(null)}
        >
          <IconX />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
        <Slider icon={IconZoomIn} label={t("zoom")} value={zoom} min={1} max={8} step={0.25} onChange={setZoom} />
        <Slider icon={IconContrast2} label={t("contrast")} value={contrast} min={0.5} max={4} step={0.1} onChange={setContrast} />
        <Slider icon={IconSun} label={t("brightness")} value={brightness} min={0.3} max={2.5} step={0.05} onChange={setBrightness} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-pressed={invert}
          onClick={() => setInvert((value) => !value)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40",
            invert && "border-primary bg-primary/10 text-primary",
          )}
        >
          {t("invert")}
        </button>
        <p className="text-xs text-muted-foreground">{t("imageTip")}</p>
      </div>
    </div>
  );
}

function Slider({
  icon: Icon,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  icon: typeof IconSun;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="w-14 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 min-w-0 flex-1 accent-primary"
      />
    </label>
  );
}
