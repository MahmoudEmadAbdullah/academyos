"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";
import {
  IconBrandWhatsapp,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconFingerprint,
  IconInfoCircle,
  IconPlayerPlay,
  IconSearch,
  IconUserOff,
  IconUserQuestion,
} from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { whatsappHref } from "@/lib/utils/whatsapp";

import { useSetStudentStatus } from "../../_hooks/use-platform-students";
import { type LeakMatch, type LeakSuspect, useTraceLeak } from "../../_hooks/use-trace-leak";
import { LeakImage } from "./leak-image";

const MIN_DIGITS = 4;

const MATCH_BADGE: Record<LeakMatch, "success" | "warning" | "muted"> = { exact: "success", partial: "warning", fuzzy: "muted" };

function describeAgent(agent: string | null): { label: string; mobile: boolean } | null {
  if (!agent) return null;
  const browser = /Edg\//.test(agent) ? "Edge" : /OPR\//.test(agent) ? "Opera" : /Chrome\//.test(agent) ? "Chrome" : /Firefox\//.test(agent) ? "Firefox" : /Safari\//.test(agent) ? "Safari" : null;
  const os = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS" : /Windows/.test(agent) ? "Windows" : /Mac OS X/.test(agent) ? "macOS" : /Linux/.test(agent) ? "Linux" : null;
  const label = [browser, os].filter(Boolean).join(" · ");
  return label ? { label, mobile: os === "Android" || os === "iOS" } : null;
}

export function LeakView() {
  const t = useTranslations("leak");
  const [digits, setDigits] = useState("");
  const trace = useTraceLeak();
  const count = digits.replace(/\D/g, "").replace(/^0+/, "").length;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:items-start">
      <div className="space-y-4">
        <form
          className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs"
          onSubmit={(event) => {
            event.preventDefault();
            if (count >= MIN_DIGITS) trace.mutate(digits);
          }}
        >
          <label htmlFor="leak-digits" className="flex items-center gap-2 text-sm font-medium">
            <IconFingerprint className="size-6 shrink-0 text-icon" aria-hidden="true" />
            {t("digitsLabel")}
          </label>
          <div className="flex gap-2">
            <Input
              id="leak-digits"
              dir="ltr"
              inputMode="tel"
              value={digits}
              maxLength={40}
              autoComplete="off"
              placeholder="+20 10 •••• ••15"
              className="h-11 text-start font-mono text-lg font-semibold tracking-wider"
              onChange={(event) => setDigits(event.target.value)}
            />
            <Button type="submit" className="h-11" disabled={count < MIN_DIGITS || trace.isPending}>
              {trace.isPending ? <Spinner data-icon="inline-start" /> : <IconSearch data-icon="inline-start" />}
              {t("search")}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t("digitsHint", { min: MIN_DIGITS })}</p>
        </form>

        <LeakImage />

        <div className="flex gap-2.5 rounded-2xl border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
          <IconInfoCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{t("whereHint")}</p>
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        {trace.error && <p className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm text-destructive">{trace.error.message}</p>}

        {!trace.data && !trace.error && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
            <IconUserQuestion className="size-9 text-icon" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{t("idleTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("idleHint")}</p>
            </div>
          </div>
        )}

        {trace.data && trace.data.suspects.length === 0 && (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
            <p className="font-medium">{t("noneTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{t("noneHint")}</p>
          </div>
        )}

        {trace.data && trace.data.suspects.length > 0 && (
          <>
            <p className="rounded-xl border border-warning/40 bg-warning/[0.06] p-3 text-xs leading-relaxed">{t("evidenceNote")}</p>
            {trace.data.suspects.map((suspect) => (
              <SuspectCard key={suspect.platformAccount} suspect={suspect} digits={trace.data.digits} />
            ))}
            {trace.data.truncated && <p className="text-xs text-muted-foreground">{t("truncated")}</p>}
          </>
        )}
      </div>
    </div>
  );
}

function Phone({ phone, digits, exact }: { phone: string; digits: string; exact: boolean }) {
  const at = exact ? phone.lastIndexOf(digits) : phone.indexOf(digits);
  if (at < 0) return <LtrText className="font-mono">{phone}</LtrText>;
  return (
    <LtrText className="font-mono">
      {phone.slice(0, at)}
      <mark className="rounded bg-primary/15 px-0.5 font-semibold text-primary">{phone.slice(at, at + digits.length)}</mark>
      {phone.slice(at + digits.length)}
    </LtrText>
  );
}

function SuspectCard({ suspect, digits }: { suspect: LeakSuspect; digits: string }) {
  const t = useTranslations("leak");
  const format = useFormatter();
  const now = useNow();
  const confirm = useConfirm();
  const { can, platform } = usePlatform();
  const setStatus = useSetStudentStatus();
  const [status, setLocalStatus] = useState(suspect.status);
  const suspended = status === "SUSPENDED";
  const name = suspect.name || t("unnamed");
  const whatsapp = whatsappHref(suspect.phone, t("whatsappText", { name, platform: platform.name }));
  const ago = (iso: string) => format.relativeTime(notAfter(iso, now), now);

  const suspend = async () => {
    const ok = await confirm({
      title: t("suspendTitle", { name }),
      description: t("suspendHint"),
      confirmLabel: t("suspend"),
      destructive: true,
    });
    if (ok) setStatus.mutate({ student: suspect.platformAccount, status: "SUSPENDED" }, { onSuccess: () => setLocalStatus("SUSPENDED") });
  };

  return (
    <article className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-base font-semibold text-primary">{name.trim().charAt(0)}</span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold">{name}</span>
              {suspended && <Badge variant="destructive">{t("suspended")}</Badge>}
            </p>
            <p className="text-sm">
              <Phone phone={suspect.phone} digits={digits} exact={suspect.match === "exact"} />
            </p>
            {suspect.email && (
              <p className="truncate text-xs text-muted-foreground">
                <LtrText>{suspect.email}</LtrText>
              </p>
            )}
          </div>
        </div>
        <Badge variant={MATCH_BADGE[suspect.match]}>{t(`match.${suspect.match}`)}</Badge>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">{t("devicesTitle")}</h3>
          {suspect.devices.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("noDevices")}</p>
          ) : (
            <ul className="space-y-1.5">
              {suspect.devices.map((device, index) => {
                const agent = describeAgent(device.userAgent);
                const Icon = agent?.mobile ? IconDeviceMobile : IconDeviceDesktop;
                return (
                  <li key={index} className="flex items-center gap-2.5 rounded-xl border p-2.5 text-xs">
                    <Icon className={cn("size-4 shrink-0", device.active ? "text-success" : "text-muted-foreground")} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{device.name || agent?.label || t("unknownDevice")}</p>
                      <p className="truncate text-muted-foreground">
                        {[device.ip?.replace(/^::ffff:/, ""), ago(device.lastUsedAt)].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {device.active && <span className="shrink-0 text-[11px] font-medium text-success">{t("sessionOpen")}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">{t("viewsTitle")}</h3>
          {suspect.views.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("noViews")}</p>
          ) : (
            <ul className="space-y-1.5">
              {suspect.views.map((view) => (
                <li key={view.lesson} className="flex items-center gap-2.5 rounded-xl border p-2.5 text-xs">
                  <IconPlayerPlay className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{view.title || "—"}</p>
                    <p className="truncate text-muted-foreground">
                      {[view.courseTitle, view.lastWatchedAt ? ago(view.lastWatchedAt) : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {view.durationSec > 0 && (
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {format.number(Math.min(1, view.watchedSec / view.durationSec), { style: "percent" })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="text-xs text-muted-foreground">
          {suspect.joinedAt ? t("joined", { date: format.dateTime(new Date(suspect.joinedAt), { day: "numeric", month: "long", year: "numeric" }) }) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          {whatsapp && (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href={whatsapp} target="_blank" rel="noreferrer" />}
              className="border-[#25D366]/40 text-[#128C4B] hover:bg-[#25D366]/10 hover:text-[#128C4B] dark:text-[#3ddc84]"
            >
              <IconBrandWhatsapp data-icon="inline-start" />
              {t("contact")}
            </Button>
          )}
          {can("PLATFORM_STUDENTS_WRITE") && !suspended && (
            <Button variant="destructive" size="sm" disabled={setStatus.isPending} onClick={suspend}>
              {setStatus.isPending ? <Spinner data-icon="inline-start" /> : <IconUserOff data-icon="inline-start" />}
              {t("suspend")}
            </Button>
          )}
        </div>
      </footer>
      {setStatus.error && <p className="text-xs text-destructive">{setStatus.error.message}</p>}
    </article>
  );
}
