"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconId, IconLock, IconPrinter, IconReceipt, IconRefresh, IconScan, IconUserSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { printHtml } from "../../../exams/_hooks/paper-print";
import {
  type ChargeState,
  type TuitionCharge,
  type TuitionPayment,
  type TuitionStudent,
  useTuitionActions,
  useTuitionSearch,
  useTuitionStudent,
} from "../../_hooks/use-tuition";
import { StudentSubscriptions } from "../subscriptions/student-subscriptions";
import { receiptDocument } from "./receipt-print";
import { AttendToggle, CameraButton, ScanBanner, scanOk, scanTone, useAttendOnScan } from "./scan-parts";
import { printCards, ReplaceCardDialog, useCardLabels } from "../../../students/_components/cards/student-cards-view";
import {
  type CardScan,
  looksLikeCard,
  useFetchStudentCard,
  useReissueStudentCard,
  useScanStudentCard,
} from "../../../students/_hooks/use-student-cards";

const TONE: Record<ChargeState, "success" | "warning" | "destructive" | "muted" | "default"> = {
  paid: "success",
  partial: "warning",
  due: "destructive",
  waived: "muted",
  decision: "default",
};

const newKey = () => crypto.randomUUID();

export function ReceptionView() {
  const t = useTranslations("tuition.reception");
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const params = useSearchParams();
  const [student, setStudent] = useState<string | null>(() => params.get("student"));
  const [scan, setScan] = useState<CardScan | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [attend] = useAttendOnScan();
  const scanner = useScanStudentCard();
  const input = useRef<HTMLInputElement>(null);

  const runScan = (raw: string) => {
    const card = looksLikeCard(raw);
    if (!card || scanner.isPending) return false;
    setText("");
    setTerm("");
    setScanError(null);
    scanner.mutate(
      { card, attend },
      {
        onSuccess: (result) => {
          setScan(result);
          scanTone(scanOk(result));
          setStudent(result.student?._id ?? null);
        },
        onError: (failure) => {
          setScan(null);
          setScanError(failure.message);
          scanTone(false);
        },
        onSettled: () => input.current?.focus(),
      },
    );
    return true;
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!looksLikeCard(text)) setTerm(text);
      else runScan(text);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  const results = useTuitionSearch(term);
  const showResults = term.trim().length >= 2 && !student && !looksLikeCard(term);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex min-w-0 max-w-2xl flex-1 basis-80 gap-2">
      <div className="relative min-w-0 flex-1">
        {scanner.isPending ? (
          <Spinner className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
        ) : (
          <IconScan className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        )}
        <Input
          ref={input}
          autoFocus
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setStudent(null);
            setScan(null);
            setScanError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && runScan(text)) event.preventDefault();
          }}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-11 ps-9 text-base"
        />
        {showResults ? (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-auto rounded-xl border bg-popover p-1 shadow-lg">
            {results.isPending ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">{t("searching")}</li>
            ) : !results.data?.length ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">{t("noResults")}</li>
            ) : (
              results.data.map((row) => (
                <li key={row._id}>
                  <button
                    type="button"
                    onClick={() => {
                      setStudent(row._id);
                      setText(row.name);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-sm hover:bg-muted"
                  >
                    <span className="min-w-0 truncate font-medium">{row.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums" dir="ltr">
                      {[row.code, row.phone].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
      <CameraButton onCode={(code) => void (runScan(code) || setScanError(t("scan.notCard")))} />
      </div>
      <AttendToggle />
      </div>

      {scan ? <ScanBanner scan={scan} onDismiss={() => setScan(null)} /> : null}
      {scanError ? <p className="rounded-2xl border border-destructive/30 bg-destructive/[0.06] px-4 py-3 text-sm text-destructive">{scanError}</p> : null}

      {student ? (
        <StudentPanel id={student} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconUserSearch className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-md text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function StudentPanel({ id }: { id: string }) {
  const t = useTranslations("tuition.reception");
  const format = useFormatter();
  const locale = useLocale();
  const money = useMoneyFormat();
  const { can, platform } = usePlatform();
  const manager = can("PLATFORM_TUITION_MANAGE");
  const view = useTuitionStudent(id);
  const actions = useTuitionActions(id);

  const [choice, setChoice] = useState<{ at: number; map: Record<string, string> } | null>(null);
  const [key, setKey] = useState(newKey);
  const [receipt, setReceipt] = useState<TuitionPayment | null>(null);
  const [discountFor, setDiscountFor] = useState<TuitionCharge | null>(null);
  const [reverseFor, setReverseFor] = useState<TuitionPayment | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = view.data;
  const payable = useMemo(() => (data?.charges ?? []).filter((row) => row.state === "due" || row.state === "partial"), [data]);
  const defaults = useMemo(() => Object.fromEntries(payable.map((row) => [row._id, String(row.remainingMinor / 100)])), [payable]);
  const picked = choice && choice.at === view.dataUpdatedAt ? choice.map : defaults;
  const setPicked = (update: (current: Record<string, string>) => Record<string, string>) =>
    setChoice({ at: view.dataUpdatedAt, map: update(picked) });

  if (view.isPending) return <Skeleton className="h-80 rounded-2xl" />;
  if (view.error || !data) return <p className="text-sm text-destructive">{view.error?.message}</p>;

  const currency = data.currency;
  const period = (row: { month: string | null; sessionAt: string | null; dueOn?: string | null }) =>
    row.dueOn
      ? t("dueOn", { date: format.dateTime(new Date(`${row.dueOn}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) })
      : row.sessionAt
      ? t("sessionOn", { date: format.dateTime(new Date(row.sessionAt), { weekday: "long", day: "numeric", month: "long" }) })
      : row.month
        ? format.dateTime(new Date(`${row.month}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })
        : "—";
  const allocations = Object.entries(picked)
    .map(([charge, value]) => ({ charge, amountMinor: toMinor(value) ?? 0 }))
    .filter((row) => row.amountMinor > 0);
  const total = allocations.reduce((sum, row) => sum + row.amountMinor, 0);

  const collect = () => {
    setError(null);
    actions.collect.mutate(
      { allocations, idempotencyKey: key },
      {
        onSuccess: (payment) => {
          setReceipt(payment);
          setKey(newKey());
        },
        onError: (failure) => setError(failure.message),
      },
    );
  };

  const print = (payment: TuitionPayment) =>
    void printHtml(
      receiptDocument(payment, { name: data.student.name, code: data.student.code }, {
        locale,
        platformName: platform.name,
        logoUrl: platform.logo?.fileUrl ?? null,
        title: t("receipt.title"),
        receiptNo: t("receipt.no"),
        date: t("receipt.date"),
        student: t("receipt.student"),
        code: t("receipt.code"),
        total: t("receipt.total"),
        collectedBy: t("receipt.collectedBy"),
        reversed: t("receipt.reversed"),
        thanks: t("receipt.thanks"),
        money: (minor) => money(minor, payment.currency),
        period,
      }),
    );

  return (
    <div className="space-y-4">
      <StudentHeader data={data} money={(minor) => money(minor, currency)} />

      {!currency ? <p className="text-sm text-destructive">{t("noCurrency")}</p> : null}

      <section className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-primary/10 bg-primary/[0.04] px-4 py-3">
          <span aria-hidden="true" className="h-6 w-1 rounded-full bg-primary" />
          <h2 className="font-semibold">{t("charges")}</h2>
        </div>
        {!data.charges.length ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("noCharges")}</p>
        ) : (
          <ul className="divide-y">
            {data.charges.map((row) => {
              const open = row.state === "due" || row.state === "partial";
              const checked = row._id in picked;
              return (
                <li key={row._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3", row.state === "decision" && "bg-amber-500/[0.06]")}>
                  {open ? (
                    <Checkbox
                      aria-label={t("pick", { name: row.label ?? row.course?.name ?? "" })}
                      checked={checked}
                      onCheckedChange={(value) =>
                        setPicked((current) => {
                          const next = { ...current };
                          if (value) next[row._id] = String(row.remainingMinor / 100);
                          else delete next[row._id];
                          return next;
                        })
                      }
                    />
                  ) : (
                    <span className="w-4" />
                  )}
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-medium">
                      {row.label ?? row.course?.name ?? "—"}
                      {row.group ? <span className="font-normal text-muted-foreground"> — {row.group.name}</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[period(row), t(`kind.${row.kind}`), row.discountMinor ? t("discounted", { amount: money(row.discountMinor, row.currency), reason: row.discountReason ?? "" }) : null]
                        .filter(Boolean)
                        .join(t("sep"))}
                    </p>
                    {row.state === "decision" && row.joinedOn ? (
                      <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                        {t("joined", { date: format.dateTime(new Date(`${row.joinedOn}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" }) })}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-end text-sm tabular-nums">
                    <p className="font-semibold">{money(row.amountMinor - row.discountMinor, row.currency)}</p>
                    {row.paidMinor ? <p className="text-xs text-muted-foreground">{t("paidSoFar", { amount: money(row.paidMinor, row.currency) })}</p> : null}
                  </div>
                  <Badge variant={TONE[row.state]}>{t(`state.${row.state}`)}</Badge>
                  {open && checked ? (
                    <Input
                      inputMode="decimal"
                      value={picked[row._id]}
                      onChange={(event) => setPicked((current) => ({ ...current, [row._id]: event.target.value }))}
                      aria-label={t("amountFor", { name: row.label ?? row.course?.name ?? "" })}
                      className="h-8 w-24 text-center tabular-nums"
                    />
                  ) : null}
                  {row.state === "decision" ? (
                    manager ? (
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actions.discount.isPending}
                          onClick={() => actions.discount.mutate({ charge: row._id, discountMinor: 0, reason: null }, { onError: (failure) => setError(failure.message) })}
                        >
                          {t("fullPrice")}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setDiscountFor(row)}>
                          {t("discount")}
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t("awaitingManager")}</span>
                    )
                  ) : manager && row.state !== "paid" && row.state !== "waived" ? (
                    <Button size="sm" variant="ghost" onClick={() => setDiscountFor(row)}>
                      {t("discount")}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        {payable.length ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 bg-primary/[0.03] px-4 py-3">
            <p className="text-sm">
              {t("total")} <b className="text-lg tabular-nums">{money(total, currency)}</b>
            </p>
            <Button onClick={collect} disabled={!total || !currency || actions.collect.isPending}>
              {actions.collect.isPending ? <Spinner data-icon="inline-start" /> : <IconReceipt data-icon="inline-start" />}
              {t("collect")}
            </Button>
            {error ? <p className="basis-full text-sm text-destructive">{error}</p> : null}
          </div>
        ) : error ? (
          <p className="border-t px-4 py-3 text-sm text-destructive">{error}</p>
        ) : null}
      </section>

      <StudentSubscriptions student={id} compact />

      {data.payments.length ? (
        <section className="overflow-hidden rounded-2xl border bg-card">
          <h2 className="border-b px-4 py-3 font-semibold">{t("payments")}</h2>
          <ul className="divide-y">
            {data.payments.map((payment) => (
              <li key={payment._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-sm", payment.reversedAt && "opacity-60")}>
                <span className="w-20 font-semibold tabular-nums">#{payment.receiptNo}</span>
                <span className="min-w-0 flex-1 basis-48 truncate text-muted-foreground">
                  {[format.dateTime(new Date(payment.createdAt), { dateStyle: "medium", timeStyle: "short" }), payment.collectedBy].filter(Boolean).join(t("sep"))}
                </span>
                <span className={cn("font-semibold tabular-nums", payment.reversedAt && "line-through")}>{money(payment.amountMinor, payment.currency)}</span>
                {payment.reversedAt ? <Badge variant="muted">{t("reversed")}</Badge> : null}
                <Button size="icon-sm" variant="ghost" onClick={() => print(payment)} aria-label={t("reprint")} title={t("reprint")}>
                  <IconPrinter />
                </Button>
                {payment.closed && !payment.reversedAt ? (
                  <Badge variant="muted" title={t("closedHint")}>
                    <IconLock data-icon="inline-start" />
                    {t("closed")}
                  </Badge>
                ) : manager && !payment.reversedAt ? (
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setReverseFor(payment)}>
                    {t("reverse")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {receipt ? (
        <Dialog open onOpenChange={(open) => !open && setReceipt(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("done", { no: receipt.receiptNo })}</DialogTitle>
              <DialogDescription>{t("doneHint", { amount: money(receipt.amountMinor, receipt.currency) })}</DialogDescription>
            </DialogHeader>
            <ul className="space-y-1 text-sm">
              {receipt.lines.map((line) => (
                <li key={line.charge} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {line.label} <span className="text-muted-foreground">({period(line)})</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">{money(line.amountMinor, receipt.currency)}</span>
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReceipt(null)}>
                {t("close")}
              </Button>
              <Button onClick={() => print(receipt)}>
                <IconPrinter data-icon="inline-start" />
                {t("print")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {discountFor ? (
        <ReasonDialog
          title={t("discountTitle", { name: discountFor.course?.name ?? "" })}
          hint={t("discountHint", { amount: money(discountFor.amountMinor, discountFor.currency) })}
          withAmount
          initialAmount={discountFor.discountMinor ? String(discountFor.discountMinor / 100) : ""}
          confirm={t("saveDiscount")}
          pending={actions.discount.isPending}
          onClose={() => setDiscountFor(null)}
          onSubmit={(amountMinor, reason) =>
            actions.discount.mutateAsync({ charge: discountFor._id, discountMinor: amountMinor ?? 0, reason }).then(() => setDiscountFor(null))
          }
        />
      ) : null}
      {reverseFor ? (
        <ReasonDialog
          title={t("reverseTitle", { no: reverseFor.receiptNo })}
          hint={t("reverseHint")}
          confirm={t("reverse")}
          destructive
          pending={actions.reverse.isPending}
          onClose={() => setReverseFor(null)}
          onSubmit={(_, reason) => actions.reverse.mutateAsync({ payment: reverseFor._id, reason }).then(() => setReverseFor(null))}
        />
      ) : null}
    </div>
  );
}

function StudentHeader({ data, money }: { data: TuitionStudent; money: (minor: number) => string }) {
  const t = useTranslations("tuition.reception");
  const s = data.student;
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-primary/15 bg-primary/[0.03] px-5 py-4">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <h2 className="text-xl font-semibold">{s.name}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {s.code ? (
            <span>
              {t("code")}: <b className="text-foreground tabular-nums" dir="ltr">{s.code}</b>
            </span>
          ) : null}
          {s.phone ? (
            <span dir="ltr" className="tabular-nums">
              {s.phone}
            </span>
          ) : null}
          {s.guardianName ? (
            <span>
              {t("guardian")}: {s.guardianName}
              {s.guardianPhone ? <span dir="ltr" className="ms-1 tabular-nums">({s.guardianPhone})</span> : null}
            </span>
          ) : null}
        </p>
        {s.groups.length ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {s.groups.map((group) => (
              <Badge key={group._id} variant="default">
                {group.name}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
      <CardActions student={s} />
      <div className="text-end">
        <p className="text-xs text-muted-foreground">{t("due")}</p>
        <p className={cn("text-2xl font-bold tabular-nums", data.dueMinor ? "text-red-600" : "text-emerald-600")}>{data.dueMinor ? money(data.dueMinor) : t("allPaid")}</p>
      </div>
    </section>
  );
}

function CardActions({ student }: { student: TuitionStudent["student"] }) {
  const t = useTranslations("tuition.reception.card");
  const { can } = usePlatform();
  const labels = useCardLabels();
  const fetchCard = useFetchStudentCard();
  const reissue = useReissueStudentCard();
  const [replacing, setReplacing] = useState(false);
  const canReplace = can("PLATFORM_STUDENTS_WRITE") || can("PLATFORM_TUITION_MANAGE");
  const sheet = "a4";

  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        size="sm"
        variant="outline"
        disabled={fetchCard.isPending}
        onClick={() => fetchCard.mutate(student._id, { onSuccess: (card) => card && void printCards([card], labels, sheet) })}
      >
        {fetchCard.isPending ? <Spinner data-icon="inline-start" /> : <IconId data-icon="inline-start" />}
        {t("print")}
      </Button>
      {canReplace ? (
        <Button size="sm" variant="ghost" onClick={() => setReplacing(true)}>
          <IconRefresh data-icon="inline-start" />
          {t("replace")}
        </Button>
      ) : null}
      <ReplaceCardDialog
        card={replacing ? { _id: student._id, name: student.name } : null}
        pending={reissue.isPending}
        error={reissue.error?.message ?? null}
        onClose={() => {
          setReplacing(false);
          reissue.reset();
        }}
        onConfirm={(card, andPrint) =>
          reissue.mutate(card._id, {
            onSuccess: (fresh) => {
              setReplacing(false);
              if (andPrint) void printCards([fresh], labels, sheet);
            },
          })
        }
      />
    </div>
  );
}

function ReasonDialog({
  title,
  hint,
  withAmount = false,
  initialAmount = "",
  confirm,
  destructive = false,
  pending,
  onClose,
  onSubmit,
}: {
  title: string;
  hint: string;
  withAmount?: boolean;
  initialAmount?: string;
  confirm: string;
  destructive?: boolean;
  pending: boolean;
  onClose: () => void;
  onSubmit: (amountMinor: number | null, reason: string) => Promise<unknown>;
}) {
  const t = useTranslations("tuition.reception");
  const [amount, setAmount] = useState(initialAmount);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    setError(null);
    const minor = withAmount ? (amount.trim() === "" || amount.trim() === "0" ? 0 : toMinor(amount)) : null;
    if (withAmount && minor === null) return setError(t("errors.amount"));
    if ((!withAmount || (minor ?? 0) > 0) && !reason.trim()) return setError(t("errors.reason"));
    onSubmit(minor, reason.trim()).catch((failure: Error) => setError(failure.message));
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{hint}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {withAmount ? (
            <Field>
              <FieldLabel htmlFor="tuition-amount">{t("discountAmount")}</FieldLabel>
              <Input id="tuition-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="tabular-nums" />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="tuition-reason">{t("reason")}</FieldLabel>
            <Input id="tuition-reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} />
          </Field>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={submit} disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
