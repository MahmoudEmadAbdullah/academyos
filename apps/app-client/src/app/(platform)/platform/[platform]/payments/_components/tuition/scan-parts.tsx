"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCamera, IconCheck, IconInfoCircle, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import type { CardScan } from "../../../students/_hooks/use-student-cards";

const ATTEND_KEY = "academyos.reception.attend";
const listeners = new Set<() => void>();
const readAttend = () => {
  try {
    return window.localStorage.getItem(ATTEND_KEY) !== "0";
  } catch {
    return true;
  }
};

export function useAttendOnScan(): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readAttend,
    () => true,
  );
  const set = (next: boolean) => {
    try {
      window.localStorage.setItem(ATTEND_KEY, next ? "1" : "0");
    } catch {
    }
    listeners.forEach((notify) => notify());
  };
  return [value, set];
}

export function AttendToggle() {
  const t = useTranslations("tuition.reception.scan");
  const [attend, setAttend] = useAttendOnScan();
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <Switch checked={attend} onCheckedChange={setAttend} />
      <span>{t("attendToggle")}</span>
    </label>
  );
}

let audio: AudioContext | null = null;
export function scanTone(ok: boolean) {
  try {
    audio ??= new AudioContext();
    const notes = ok ? [[1046, 0, 0.09]] : [[330, 0, 0.12], [262, 0.15, 0.16]];
    for (const [freq, at, length] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = audio.currentTime + at;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch {
  }
}

export function scanOk(scan: CardScan): boolean {
  if (scan.error || !scan.student) return false;
  const state = scan.attendance?.state;
  return state === "RECORDED" || state === "ALREADY" || state === "SKIPPED" || state === "NONE" || state === "NOT_ALLOWED";
}

type Tone = "success" | "info" | "warning" | "danger";
const TONES: Record<Tone, string> = {
  success: "border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-900 dark:text-emerald-200",
  info: "border-primary/20 bg-primary/[0.05] text-foreground",
  warning: "border-amber-500/35 bg-amber-500/[0.08] text-amber-900 dark:text-amber-200",
  danger: "border-destructive/30 bg-destructive/[0.06] text-destructive",
};
const ICONS = { success: IconCheck, info: IconInfoCircle, warning: IconAlertTriangle, danger: IconX } as const;

export function ScanBanner({ scan, onDismiss }: { scan: CardScan; onDismiss: () => void }) {
  const t = useTranslations("tuition.reception.scan");
  const tReject = useTranslations("tuition.reception.scan.reject");
  const format = useFormatter();
  const a = scan.attendance;

  let tone: Tone;
  let title: string;
  let detail: string | null = null;
  if (scan.error || !scan.student) {
    tone = "danger";
    title = t(`error.${scan.error ?? "INVALID"}`);
    detail = t(`errorHint.${scan.error ?? "INVALID"}`);
  } else {
    const name = scan.student.name;
    const session = a?.title ? [a.courseTitle, a.title].filter((part, index, all) => part && all.indexOf(part) === index).join(" — ") : null;
    const time = a?.startsAt ? format.dateTime(new Date(a.startsAt), { hour: "numeric", minute: "2-digit" }) : null;
    switch (a?.state) {
      case "RECORDED":
        tone = a.status === "LATE" ? "warning" : "success";
        title = a.status === "LATE" ? t("lateTitle", { name, minutes: a.lateMinutes }) : t("recordedTitle", { name });
        detail = session ? t("sessionAt", { session, time: time ?? "" }) : null;
        break;
      case "ALREADY":
        tone = "info";
        title = t("alreadyTitle", { name });
        detail = [session ? t("sessionAt", { session, time: time ?? "" }) : null, a.checkedInAt ? t("since", { time: format.dateTime(new Date(a.checkedInAt), { hour: "numeric", minute: "2-digit" }) }) : null]
          .filter(Boolean)
          .join(t("sep"));
        break;
      case "REJECTED":
        tone = "warning";
        title = t("rejectedTitle", { name });
        detail = a.rejection ? tReject(a.rejection) : null;
        break;
      case "SUSPENDED":
        tone = "danger";
        title = t("suspendedTitle", { name });
        detail = t("suspendedHint");
        break;
      case "NOT_ALLOWED":
        tone = "info";
        title = t("openedTitle", { name });
        detail = t("notAllowedHint");
        break;
      case "SKIPPED":
        tone = "info";
        title = t("openedTitle", { name });
        detail = t("skippedHint");
        break;
      default:
        tone = "info";
        title = t("openedTitle", { name });
        detail = t("noneHint");
    }
  }
  const Icon = ICONS[tone];

  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3 animate-in fade-in slide-in-from-top-1", TONES[tone])}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {detail ? <p className="text-sm opacity-80">{detail}</p> : null}
      </div>
      <button type="button" onClick={onDismiss} className="rounded-md p-1 opacity-60 hover:opacity-100" aria-label={t("dismiss")}>
        <IconX className="size-4" />
      </button>
    </div>
  );
}

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats: () => Promise<string[]> };

export function CameraButton({ onCode }: { onCode: (code: string) => void }) {
  const t = useTranslations("tuition.reception.scan");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.04] px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/[0.08]"
      >
        <IconCamera className="size-4" aria-hidden="true" />
        {t("camera")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("cameraTitle")}</DialogTitle>
            <DialogDescription>{t("cameraHint")}</DialogDescription>
          </DialogHeader>
          {open ? (
            <CameraView
              onCode={(code) => {
                setOpen(false);
                onCode(code);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CameraView({ onCode }: { onCode: (code: string) => void }) {
  const t = useTranslations("tuition.reception.scan");
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<"starting" | "scanning" | "unsupported" | "denied">("starting");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    const run = async () => {
      const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      const formats = Native ? await Native.getSupportedFormats().catch(() => [] as string[]) : [];
      if (!Native || !formats.includes("qr_code") || !navigator.mediaDevices?.getUserMedia) return setStage("unsupported");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch {
        return setStage("denied");
      }
      if (stopped || !video.current) return stream.getTracks().forEach((track) => track.stop());
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      setStage("scanning");
      const detector = new Native({ formats: ["qr_code"] });
      const tick = async () => {
        if (stopped || !video.current) return;
        const found = await detector.detect(video.current).catch(() => []);
        const value = found.map((row) => row.rawValue).find(Boolean);
        if (value) return onCode(value);
        timer = window.setTimeout(tick, 200);
      };
      void tick();
    };
    void run();
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (stage === "unsupported" || stage === "denied") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <IconCamera className="size-9 text-icon" aria-hidden="true" />
        <p className="max-w-xs text-sm text-muted-foreground">{t(stage === "denied" ? "cameraDenied" : "cameraUnsupported")}</p>
      </div>
    );
  }
  return (
    <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-2xl bg-black">
      <video ref={video} muted playsInline className="size-full object-cover" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[18%]">
        {["top-0 start-0 border-t-4 border-s-4 rounded-ss-xl", "top-0 end-0 border-t-4 border-e-4 rounded-se-xl", "bottom-0 start-0 border-b-4 border-s-4 rounded-es-xl", "bottom-0 end-0 border-b-4 border-e-4 rounded-ee-xl"].map(
          (corner) => (
            <span key={corner} className={cn("absolute size-8 border-primary", corner)} />
          ),
        )}
      </div>
      {stage === "starting" ? <p className="absolute inset-x-0 bottom-3 text-center text-xs text-white/80">{t("cameraStarting")}</p> : null}
    </div>
  );
}
