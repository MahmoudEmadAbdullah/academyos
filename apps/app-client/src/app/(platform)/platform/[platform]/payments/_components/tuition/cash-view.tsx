"use client";

import { useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconBuildingBank,
  IconCheck,
  IconLock,
  IconMinus,
  IconPlus,
  IconPrinter,
  IconReceipt,
  IconRefresh,
  IconUsers,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { printHtml } from "../../../exams/_hooks/paper-print";
import {
  type CashClose,
  type CashCloseStatus,
  EGP_DENOMINATIONS,
  useCashActions,
  useCashClose,
  useCashCloses,
  useCashDrawer,
} from "../../_hooks/use-tuition-cash";
import { cashSlipDocument } from "./cash-print";

const STATUS_TONE: Record<CashCloseStatus, "warning" | "success" | "muted"> = { SUBMITTED: "warning", CONFIRMED: "success", REOPENED: "muted" };

function DiffPill({ diffMinor, currency, className }: { diffMinor: number; currency: string | null; className?: string }) {
  const t = useTranslations("tuition.cash");
  const money = useMoneyFormat();
  const kind = diffMinor === 0 ? "match" : diffMinor < 0 ? "short" : "over";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums",
        kind === "match" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        kind === "short" && "bg-red-500/10 text-red-700 dark:text-red-300",
        kind === "over" && "bg-amber-500/12 text-amber-800 dark:text-amber-300",
        className,
      )}
    >
      {kind === "match" ? <IconCheck className="size-3.5" aria-hidden="true" /> : <IconAlertTriangle className="size-3.5" aria-hidden="true" />}
      {kind === "match" ? t("diff.match") : `${t(`diff.${kind}`)} ${money(Math.abs(diffMinor), currency)}`}
    </span>
  );
}

export function CashView() {
  const t = useTranslations("tuition.cash");
  const [status, setStatus] = useState<CashCloseStatus | null>(null);
  const [collector, setCollector] = useState<string>("");
  const [month, setMonth] = useState<string>("");
  const [closing, setClosing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const closes = useCashCloses({ status, collector: collector || null, month: month || null });
  const format = useFormatter();
  const months = useMemo(() => {
    const [year, current] = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" }).format(new Date()).split("-").map(Number);
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(year, current - 1 - index, 15));
      return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    });
  }, []);
  const data = closes.data;
  const collectors = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of data?.closes ?? []) map.set(row.collectorId, row.collector);
    for (const row of data?.openDrawers ?? []) map.set(row.collector, row.name);
    return [...map.entries()];
  }, [data]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(data?.manager ? "subtitleManager" : "subtitle")}</p>
      </header>

      <div className={cn("grid grid-cols-1 gap-4", data?.manager && "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]")}>
        <DrawerCard onClose={() => setClosing(true)} />
        {data?.manager && data.overview ? <ManagerPanel data={data} onOpen={setOpenId} onPending={() => setStatus("SUBMITTED")} /> : null}
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="me-auto text-lg font-semibold">{t(data?.manager ? "history" : "myHistory")}</h2>
          <div className="inline-flex rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("statusFilter")}>
            {([null, "SUBMITTED", "CONFIRMED", "REOPENED"] as (CashCloseStatus | null)[]).map((value) => (
              <button
                key={value ?? "all"}
                type="button"
                role="radio"
                aria-checked={status === value}
                onClick={() => setStatus(value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                  status === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {value ? t(`status.${value}`) : t("all")}
              </button>
            ))}
          </div>
          {data?.manager ? (
            <NativeSelect value={collector} onChange={(event) => setCollector(event.target.value)} className="h-8 w-auto min-w-40 text-sm" aria-label={t("collector")}>
              <option value="">{t("allCollectors")}</option>
              {collectors.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          ) : null}
          <NativeSelect value={month} onChange={(event) => setMonth(event.target.value)} className="h-8 w-auto min-w-36 text-sm" aria-label={t("month")}>
            <option value="">{t("allMonths")}</option>
            {months.map((value) => (
              <option key={value} value={value}>
                {format.dateTime(new Date(`${value}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })}
              </option>
            ))}
          </NativeSelect>
        </div>

        {closes.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : closes.error ? (
          <p className="text-sm text-destructive">{closes.error.message}</p>
        ) : !data?.closes.length ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-12 text-center">
            <IconReceipt className="size-9 text-icon" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
        ) : (
          <ul className="overflow-hidden rounded-2xl border bg-card">
            {data.closes.map((row) => (
              <CloseRow key={row._id} row={row} showCollector={data.manager} onOpen={() => setOpenId(row._id)} />
            ))}
          </ul>
        )}
      </section>

      {closing ? <CloseDialog onDone={() => setClosing(false)} onOpen={setOpenId} /> : null}
      {openId ? <CloseDetailsDialog id={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

function DrawerCard({ onClose }: { onClose: () => void }) {
  const t = useTranslations("tuition.cash");
  const format = useFormatter();
  const money = useMoneyFormat();
  const drawer = useCashDrawer();
  const data = drawer.data;
  const time = (value: string) => format.dateTime(new Date(value), { hour: "numeric", minute: "2-digit" });
  const day = (value: string) => format.dateTime(new Date(value), { weekday: "long", day: "numeric", month: "long" });

  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-card">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 size-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative flex flex-wrap items-end gap-x-6 gap-y-4 px-5 pt-5 pb-4">
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <IconBuildingBank className="size-4" aria-hidden="true" />
            {t("drawer.label")}
          </p>
          {drawer.isPending ? (
            <Skeleton className="h-11 w-48" />
          ) : (
            <p className="text-4xl font-bold tracking-tight tabular-nums">{money(data?.expectedMinor ?? 0, data?.currency ?? null)}</p>
          )}
          {data?.receipts ? (
            <p className="text-sm text-muted-foreground">
              {[
                t("drawer.receipts", { count: data.receipts - data.reversed }),
                data.reversed ? t("drawer.reversed", { count: data.reversed }) : null,
                data.from ? t("drawer.since", { time: time(data.from), day: day(data.from) }) : null,
              ]
                .filter(Boolean)
                .join(t("sep"))}
            </p>
          ) : drawer.data ? (
            <p className="text-sm text-muted-foreground">{t("drawer.empty")}</p>
          ) : null}
        </div>
        <Button size="lg" onClick={onClose} disabled={!data?.receipts}>
          <IconLock data-icon="inline-start" />
          {t("drawer.close")}
        </Button>
      </div>

      {data?.payments.length ? (
        <ul className="relative max-h-72 divide-y overflow-auto border-t border-primary/10">
          {data.payments.map((row) => (
            <li key={row._id} className={cn("flex items-center gap-3 px-5 py-2 text-sm", row.reversedAt && "text-muted-foreground")}>
              <span className="w-14 shrink-0 font-semibold tabular-nums text-muted-foreground">#{row.receiptNo}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{row.studentName}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{time(row.createdAt)}</span>
              {row.reversedAt ? <Badge variant="muted">{t("drawer.reversedBadge")}</Badge> : null}
              <span className={cn("w-24 shrink-0 text-end font-semibold tabular-nums", row.reversedAt && "line-through")}>{money(row.amountMinor, data.currency)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ManagerPanel({
  data,
  onOpen,
  onPending,
}: {
  data: NonNullable<ReturnType<typeof useCashCloses>["data"]>;
  onOpen: (id: string) => void;
  onPending: () => void;
}) {
  const t = useTranslations("tuition.cash.manager");
  const format = useFormatter();
  const money = useMoneyFormat();
  const overview = data.overview!;
  const held = data.openDrawers.reduce((sum, row) => sum + row.expectedMinor, 0);
  const firstPending = data.closes.find((row) => row.status === "SUBMITTED" && row.actionable);

  return (
    <section className="grid grid-cols-1 gap-3">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => (firstPending ? onOpen(firstPending._id) : onPending())}
          className={cn(
            "rounded-2xl border bg-card p-4 text-start transition-colors hover:border-primary/40",
            overview.pending > 0 && "border-amber-500/40 bg-amber-500/[0.05]",
          )}
        >
          <p className="text-xs text-muted-foreground">{t("pending")}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{overview.pending}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{money(overview.pendingMinor, data.currency)}</p>
        </button>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t("monthDiff", { month: format.dateTime(new Date(`${overview.month}-15T12:00:00Z`), { month: "long", timeZone: "UTC" }) })}</p>
          <div className="mt-1.5">
            <DiffPill diffMinor={overview.monthDiffMinor} currency={data.currency} className="text-sm" />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("monthCounted", { amount: money(overview.monthCountedMinor, data.currency) })}
            {overview.monthShortCount ? ` ${t("sep")} ${t("shortCount", { count: overview.monthShortCount })}` : null}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-card">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <IconUsers className="size-4 text-icon" aria-hidden="true" />
          <h2 className="me-auto text-sm font-semibold">{t("openDrawers")}</h2>
          {held ? <span className="text-sm font-semibold tabular-nums">{money(held, data.currency)}</span> : null}
        </div>
        {data.openDrawers.length ? (
          <ul className="divide-y">
            {data.openDrawers.map((row) => (
              <li key={row.collector} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t("receipts", { count: row.receipts })}
                  {row.from ? ` ${t("sep")} ${t("since", { time: format.dateTime(new Date(row.from), { hour: "numeric", minute: "2-digit" }) })}` : null}
                </span>
                <span className="w-24 shrink-0 text-end font-semibold tabular-nums">{money(row.expectedMinor, data.currency)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("allClosed")}</p>
        )}
      </div>
    </section>
  );
}

function CloseRow({ row, showCollector, onOpen }: { row: CashClose; showCollector: boolean; onOpen: () => void }) {
  const t = useTranslations("tuition.cash");
  const format = useFormatter();
  const money = useMoneyFormat();
  const when = (value: string) => format.dateTime(new Date(value), { hour: "numeric", minute: "2-digit" });
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn("flex w-full flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 text-start transition-colors last:border-b-0 hover:bg-muted/40", row.status === "REOPENED" && "opacity-70")}
      >
        <span className="w-12 shrink-0 text-sm font-bold tabular-nums text-primary">#{row.closeNo}</span>
        <span className="min-w-0 flex-1 basis-48">
          <span className="block truncate font-medium">{showCollector ? row.collector : format.dateTime(new Date(row.to), { weekday: "long", day: "numeric", month: "long" })}</span>
          <span className="block text-xs text-muted-foreground">
            {[
              showCollector ? format.dateTime(new Date(row.to), { day: "numeric", month: "long" }) : null,
              row.from ? `${when(row.from)} – ${when(row.to)}` : when(row.to),
              t("receiptsCount", { count: row.receipts - row.reversed }),
            ]
              .filter(Boolean)
              .join(t("sep"))}
          </span>
        </span>
        <span className="text-end text-sm tabular-nums">
          <span className="block font-semibold">{money(row.countedMinor, row.currency)}</span>
          <span className="block text-xs text-muted-foreground">{t("ofExpected", { amount: money(row.expectedMinor, row.currency) })}</span>
        </span>
        <DiffPill diffMinor={row.diffMinor} currency={row.currency} />
        <Badge variant={STATUS_TONE[row.status]}>{t(`status.${row.status}`)}</Badge>
      </button>
    </li>
  );
}

function CloseDialog({ onDone, onOpen }: { onDone: () => void; onOpen: (id: string) => void }) {
  const t = useTranslations("tuition.cash.close");
  const tCash = useTranslations("tuition.cash");
  const money = useMoneyFormat();
  const drawer = useCashDrawer();
  const actions = useCashActions();
  const print = useSlipPrinter();
  const currency = drawer.data?.currency ?? null;
  const egp = (currency ?? "").toUpperCase() === "EGP";
  const [mode, setMode] = useState<"pieces" | "amount">(egp ? "pieces" : "amount");
  const [pieces, setPieces] = useState<Record<number, string>>({});
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<CashClose | null>(null);

  const expected = drawer.data?.expectedMinor ?? 0;
  const counted =
    mode === "pieces" ? EGP_DENOMINATIONS.reduce((sum, value) => sum + value * (Number.parseInt(pieces[value] ?? "", 10) || 0), 0) : (toMinor(amount) ?? 0);
  const touched = mode === "pieces" ? Object.values(pieces).some((value) => value !== "") : amount !== "";
  const diff = counted - expected;

  const bump = (value: number, delta: number) =>
    setPieces((current) => ({ ...current, [value]: String(Math.max(0, (Number.parseInt(current[value] ?? "", 10) || 0) + delta)) }));

  const submit = () => {
    setError(null);
    if (diff !== 0 && !note.trim()) return setError(t("noteRequired"));
    actions.close.mutate(
      {
        countedMinor: counted,
        expectedSeenMinor: expected,
        denominations:
          mode === "pieces"
            ? EGP_DENOMINATIONS.map((value) => ({ valueMinor: value, count: Number.parseInt(pieces[value] ?? "", 10) || 0 })).filter((row) => row.count > 0)
            : null,
        note: note.trim() || null,
        idempotencyKey: key,
      },
      {
        onSuccess: (result) => setDone(result.close),
        onError: (failure) => {
          setError(failure.message);
          setKey(crypto.randomUUID());
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => (!open ? onDone() : null)}>
      <DialogContent className="sm:max-w-2xl">
        {done ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <span className="flex size-14 items-center justify-center text-emerald-600">
              <IconCheck className="size-12" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-xl">{t("doneTitle", { no: done.closeNo })}</DialogTitle>
              <DialogDescription>{t("doneHint", { amount: money(done.countedMinor, done.currency) })}</DialogDescription>
            </div>
            <DiffPill diffMinor={done.diffMinor} currency={done.currency} className="text-sm" />
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Button variant="outline" onClick={() => print(done)}>
                <IconPrinter data-icon="inline-start" />
                {t("printSlip")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  onDone();
                  onOpen(done._id);
                }}
              >
                {t("viewClose")}
              </Button>
              <Button onClick={onDone}>{t("finish")}</Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("hint")}</DialogDescription>
            </DialogHeader>

            {egp ? (
              <div className="inline-flex w-fit rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("mode")}>
                {(["pieces", "amount"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={mode === value}
                    onClick={() => setMode(value)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                      mode === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(`modes.${value}`)}
                  </button>
                ))}
              </div>
            ) : null}

            {mode === "pieces" ? (
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {EGP_DENOMINATIONS.map((value) => {
                  const count = Number.parseInt(pieces[value] ?? "", 10) || 0;
                  return (
                    <li key={value} className={cn("flex items-center gap-2 rounded-xl border px-2.5 py-1.5", count > 0 && "border-primary/30 bg-primary/[0.04]")}>
                      <span className="flex h-8 w-16 shrink-0 items-center justify-center rounded-md border-s-4 border-primary bg-muted/60 text-sm font-bold tabular-nums">
                        {value >= 100 ? value / 100 : `${value}`}
                        <span className="ms-0.5 text-[10px] font-medium text-muted-foreground">{value >= 100 ? t("pound") : t("piaster")}</span>
                      </span>
                      <Button type="button" size="icon-sm" variant="ghost" aria-label={t("less")} onClick={() => bump(value, -1)} disabled={!count}>
                        <IconMinus />
                      </Button>
                      <Input
                        inputMode="numeric"
                        value={pieces[value] ?? ""}
                        onChange={(event) => setPieces((current) => ({ ...current, [value]: event.target.value.replace(/[^\d]/g, "") }))}
                        placeholder="0"
                        aria-label={t("countOf", { value: value / 100 })}
                        className="h-8 w-14 px-1 text-center tabular-nums"
                      />
                      <Button type="button" size="icon-sm" variant="ghost" aria-label={t("more")} onClick={() => bump(value, 1)}>
                        <IconPlus />
                      </Button>
                      <span className="ms-auto text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">{count ? money(value * count, currency) : ""}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Input
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={t("amount")}
                aria-label={t("amount")}
                className="h-12 text-center text-xl font-semibold tabular-nums"
                autoFocus
              />
            )}

            <div
              className={cn(
                "grid grid-cols-3 gap-2 rounded-2xl border px-4 py-3 text-center",
                !touched ? "bg-muted/30" : diff === 0 ? "border-emerald-500/30 bg-emerald-500/[0.06]" : diff < 0 ? "border-red-500/30 bg-red-500/[0.05]" : "border-amber-500/35 bg-amber-500/[0.06]",
              )}
            >
              <div>
                <p className="text-xs text-muted-foreground">{t("expected")}</p>
                <p className="font-semibold tabular-nums">{money(expected, currency)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t("counted")}</p>
                <p className="text-lg font-bold tabular-nums">{money(counted, currency)}</p>
              </div>
              <div className="flex flex-col items-center gap-1">
                <p className="text-xs text-muted-foreground">{tCash("diffLabel")}</p>
                {touched ? <DiffPill diffMinor={diff} currency={currency} /> : <span className="text-sm text-muted-foreground">—</span>}
              </div>
            </div>

            {touched && diff !== 0 ? (
              <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder={t("notePlaceholder")} aria-label={t("note")} rows={2} maxLength={300} />
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <DialogFooter>
              <Button variant="ghost" onClick={onDone}>
                {t("cancel")}
              </Button>
              <Button onClick={submit} disabled={!touched || actions.close.isPending || !drawer.data?.receipts}>
                {actions.close.isPending ? <Spinner data-icon="inline-start" /> : <IconLock data-icon="inline-start" />}
                {t("submit")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CloseDetailsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTranslations("tuition.cash");
  const format = useFormatter();
  const money = useMoneyFormat();
  const details = useCashClose(id);
  const actions = useCashActions();
  const print = useSlipPrinter();
  const [note, setNote] = useState("");
  const [reopening, setReopening] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const close = details.data?.close;
  const stamp = (value: string) => format.dateTime(new Date(value), { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent className="sm:max-w-2xl">
        {!close ? (
          details.error ? (
            <p className="text-sm text-destructive">{details.error.message}</p>
          ) : (
            <>
              <DialogTitle className="sr-only">{t("title")}</DialogTitle>
              <Skeleton className="h-72 rounded-2xl" />
            </>
          )
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                {t("details.title", { no: close.closeNo })}
                <Badge variant={STATUS_TONE[close.status]}>{t(`status.${close.status}`)}</Badge>
              </DialogTitle>
              <DialogDescription className="flex flex-wrap gap-x-2">
                <bdi className="font-medium text-foreground">{close.collector}</bdi>
                <span>{close.from ? `${stamp(close.from)} ← ${stamp(close.to)}` : stamp(close.to)}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-primary/15 bg-primary/[0.03] px-4 py-3 text-center">
              <div>
                <p className="text-xs text-muted-foreground">{t("close.expected")}</p>
                <p className="font-semibold tabular-nums">{money(close.expectedMinor, close.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t("close.counted")}</p>
                <p className="text-lg font-bold tabular-nums">{money(close.countedMinor, close.currency)}</p>
              </div>
              <div className="flex flex-col items-center gap-1">
                <p className="text-xs text-muted-foreground">{t("diffLabel")}</p>
                <DiffPill diffMinor={close.diffMinor} currency={close.currency} />
              </div>
            </div>

            {close.note ? (
              <p className="rounded-xl border-s-4 border-amber-500 bg-amber-500/[0.06] px-3 py-2 text-sm">
                <b>{t("details.note")}:</b> {close.note}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {close.denominations?.length ? (
                <div className="rounded-xl border">
                  <h3 className="border-b px-3 py-2 text-sm font-semibold">{t("details.denominations")}</h3>
                  <ul className="divide-y text-sm">
                    {close.denominations.map((row) => (
                      <li key={row.valueMinor} className="flex items-center gap-2 px-3 py-1.5 tabular-nums">
                        <span className="w-20 font-medium">{money(row.valueMinor, close.currency)}</span>
                        <span className="text-muted-foreground">× {row.count}</span>
                        <span className="ms-auto font-semibold">{money(row.valueMinor * row.count, close.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className={cn("rounded-xl border", !close.denominations?.length && "md:col-span-2")}>
                <h3 className="border-b px-3 py-2 text-sm font-semibold">{t("details.receipts", { count: details.data!.payments.length })}</h3>
                <ul className="max-h-60 divide-y overflow-auto text-sm">
                  {details.data!.payments.map((row, index) => (
                    <li key={row._id} className={cn("flex items-center gap-2 px-3 py-1.5", row.reversedAt && "text-muted-foreground")}>
                      <span className="w-12 shrink-0 tabular-nums text-muted-foreground">#{row.receiptNo}</span>
                      <span className="min-w-0 flex-1 truncate">{details.data!.studentNames[index]}</span>
                      <span className={cn("shrink-0 font-semibold tabular-nums", row.reversedAt && "line-through")}>{money(row.amountMinor, row.currency)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <ol className="space-y-1.5 border-s-2 border-primary/20 ps-4 text-sm">
              <li>{t("details.submitted", { name: close.collector, at: stamp(close.to) })}</li>
              {close.confirmedAt ? (
                <li className="text-emerald-700 dark:text-emerald-300">
                  {t("details.confirmed", { name: close.confirmedBy ?? "—", at: stamp(close.confirmedAt) })}
                  {close.confirmNote ? ` — ${close.confirmNote}` : null}
                </li>
              ) : null}
              {close.reopenedAt ? (
                <li className="text-muted-foreground">
                  {t("details.reopened", { name: close.reopenedBy ?? "—", at: stamp(close.reopenedAt) })} — {close.reopenReason}
                </li>
              ) : null}
            </ol>

            {close.actionable ? (
              reopening ? (
                <div className="space-y-2 rounded-xl border border-destructive/30 p-3">
                  <p className="text-sm text-muted-foreground">{t("details.reopenHint")}</p>
                  <Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("details.reopenReason")} rows={2} maxLength={200} />
                </div>
              ) : (
                <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder={t("details.confirmNote")} maxLength={300} />
              )
            ) : close.status === "SUBMITTED" ? (
              <p className="text-sm text-muted-foreground">{t("details.waiting")}</p>
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <DialogFooter className="sm:justify-between">
              <Button variant="outline" onClick={() => print(close)}>
                <IconPrinter data-icon="inline-start" />
                {t("close.printSlip")}
              </Button>
              {close.actionable ? (
                <div className="flex flex-wrap gap-2">
                  {reopening ? (
                    <>
                      <Button variant="ghost" onClick={() => setReopening(false)}>
                        {t("close.cancel")}
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={!reason.trim() || actions.reopen.isPending}
                        onClick={() =>
                          actions.reopen.mutate({ id: close._id, reason: reason.trim() }, { onSuccess: onClose, onError: (failure) => setError(failure.message) })
                        }
                      >
                        {actions.reopen.isPending ? <Spinner data-icon="inline-start" /> : <IconRefresh data-icon="inline-start" />}
                        {t("details.reopen")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="ghost" onClick={() => setReopening(true)}>
                        <IconRefresh data-icon="inline-start" />
                        {t("details.reopen")}
                      </Button>
                      <Button
                        disabled={actions.confirm.isPending}
                        onClick={() => actions.confirm.mutate({ id: close._id, note: note.trim() || null }, { onError: (failure) => setError(failure.message) })}
                      >
                        {actions.confirm.isPending ? <Spinner data-icon="inline-start" /> : <IconCheck data-icon="inline-start" />}
                        {t("details.confirm")}
                      </Button>
                    </>
                  )}
                </div>
              ) : null}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function useSlipPrinter() {
  const t = useTranslations("tuition.cash");
  const locale = useLocale();
  const money = useMoneyFormat();
  const { platform } = usePlatform();
  return (close: CashClose) =>
    void printHtml(
      cashSlipDocument(close, {
        locale,
        platformName: platform.name,
        logoUrl: platform.logo?.fileUrl ?? null,
        title: t("slip.title"),
        no: t("slip.no"),
        collector: t("slip.collector"),
        period: t("slip.period"),
        receipts: t("slip.receipts"),
        reversed: t("slip.reversed"),
        expected: t("close.expected"),
        counted: t("close.counted"),
        diff: t("diffLabel"),
        match: t("diff.match"),
        short: t("diff.short"),
        over: t("diff.over"),
        denominations: t("details.denominations"),
        note: t("details.note"),
        status: t("slip.status"),
        statusText: t(`status.${close.status}`),
        signCollector: t("slip.signCollector"),
        signReceiver: t("slip.signReceiver"),
        money: (minor) => money(minor, close.currency),
        denomination: (valueMinor) => money(valueMinor, close.currency),
      }),
    );
}
