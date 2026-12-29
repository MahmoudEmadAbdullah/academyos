"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { usePlatformCourses } from "../../../courses/_hooks/use-platform-courses";
import { useStudentGroups } from "../../../students/_hooks/use-access";
import { type SubscriptionBilling, SUBSCRIPTION_LIMITS, useSubscriptionActions } from "../../_hooks/use-subscriptions";

const BILLINGS: SubscriptionBilling[] = ["GROUP", "MONTHLY", "ONCE", "FOREVER", "FREE"];

const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
const addDaysTo = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const addMonthsTo = (day: string, months: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
};

type Installment = { key: number; dueOn: string; amount: string };

export function SubscriptionDialog({ students, onClose, onCreated }: { students: { _id: string; name: string }[]; onClose: () => void; onCreated?: () => void }) {
  const t = useTranslations("subscriptions.create");
  const tb = useTranslations("subscriptions.billing");
  const money = useMoneyFormat();
  const { can } = usePlatform();
  const manage = can("PLATFORM_TUITION_MANAGE");
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();
  const actions = useSubscriptionActions();

  const today = cairoToday();
  const [billing, setBilling] = useState<SubscriptionBilling>("GROUP");
  const [group, setGroup] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [allCourses, setAllCourses] = useState(false);
  const [price, setPrice] = useState("");
  const [startsOn, setStartsOn] = useState(today);
  const [endsOn, setEndsOn] = useState("");
  const [percent, setPercent] = useState("");
  const [reason, setReason] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [split, setSplit] = useState<Installment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const groupOptions = groups.data ?? [];
  const courseOptions = courses.data?.data ?? [];
  const custom = billing !== "GROUP";
  const priced = billing === "MONTHLY" || billing === "ONCE" || billing === "FOREVER";
  const installable = billing === "ONCE" || billing === "FOREVER";
  const priceMinor = toMinor(price);
  const splitTotal = split.reduce((sum, row) => sum + (toMinor(row.amount) ?? 0), 0);

  const choose = (value: SubscriptionBilling) => {
    setBilling(value);
    setError(null);
    if (value === "ONCE" && !endsOn) setEndsOn(addMonthsTo(startsOn, 4));
    if (value === "FOREVER") setEndsOn("");
    if (value !== "ONCE" && value !== "FOREVER") setSplit([]);
  };

  const splitEvenly = (count: number) => {
    if (!priceMinor) return setError(t("errors.price"));
    const base = Math.floor(priceMinor / count / 100) * 100;
    setSplit(
      Array.from({ length: count }, (_, index) => ({
        key: Date.now() + index,
        dueOn: addMonthsTo(startsOn, index),
        amount: String((index === count - 1 ? priceMinor - base * (count - 1) : base) / 100),
      })),
    );
  };

  const summary = useMemo(() => {
    if (billing === "GROUP") return group ? t("summary.group") : null;
    if (billing === "FREE") return t("summary.free");
    if (!priceMinor) return null;
    const after = percent ? Math.round(priceMinor * (1 - Number(percent) / 100)) : priceMinor;
    return billing === "MONTHLY" ? t("summary.monthly", { amount: money(after, null) }) : t("summary.once", { amount: money(after, null) });
  }, [billing, group, percent, priceMinor, money, t]);

  const submit = () => {
    setError(null);
    if (billing === "GROUP" && !group) return setError(t("errors.group"));
    if (custom && !allCourses && !picked.length) return setError(t("errors.courses"));
    if (priced && !priceMinor) return setError(t("errors.price"));
    if (billing === "ONCE" && !endsOn) return setError(t("errors.endsOn"));
    if (endsOn && endsOn < startsOn) return setError(t("errors.range"));
    const discount = Number(percent || 0);
    if (!Number.isInteger(discount) || discount < 0 || discount > 100) return setError(t("errors.percent"));
    if (discount > 0 && !reason.trim()) return setError(t("errors.reason"));
    if (billing === "FREE" && !note.trim()) return setError(t("errors.note"));
    if (split.length && splitTotal !== priceMinor) return setError(t("errors.split", { total: money(priceMinor ?? 0, null) }));

    actions.create.mutate(
      {
        students: students.map((row) => row._id),
        billing,
        title: title.trim() || null,
        group: billing === "GROUP" ? group : null,
        courses: custom && !allCourses ? picked : null,
        allCourses: custom ? allCourses : null,
        priceMinor: priced ? priceMinor : null,
        discountPercent: billing === "FREE" ? 0 : discount,
        discountReason: discount ? reason.trim() : null,
        installments: installable && split.length ? split.map((row) => ({ dueOn: row.dueOn, amountMinor: toMinor(row.amount) ?? 0 })) : null,
        startsOn,
        endsOn: billing === "FOREVER" || billing === "GROUP" ? null : endsOn || null,
        note: note.trim() || null,
      },
      {
        onSuccess: () => {
          onCreated?.();
          onClose();
        },
        onError: (failure) => setError(failure.message),
      },
    );
  };

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{students.length === 1 ? t("titleOne", { name: students[0].name }) : t("titleMany", { count: students.length })}</DialogTitle>
          <DialogDescription>{manage ? t("hint") : t("hintReception")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {manage ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={t("billing")}>
              {BILLINGS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={billing === value}
                  onClick={() => choose(value)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-start text-sm transition-colors",
                    billing === value ? "border-primary bg-primary/[0.06] font-medium text-primary" : "hover:bg-muted/50",
                  )}
                >
                  <span className="block">{tb(value)}</span>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{t(`billingHint.${value}`)}</span>
                </button>
              ))}
            </div>
          ) : null}

          {billing === "GROUP" ? (
            <Field>
              <FieldLabel htmlFor="sub-group">{t("group")}</FieldLabel>
              <NativeSelect id="sub-group" value={group} onChange={(event) => setGroup(event.target.value)} className="w-full">
                <option value="">{t("chooseGroup")}</option>
                {groupOptions.map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.name}
                  </option>
                ))}
              </NativeSelect>
              <FieldDescription>{t("groupHint")}</FieldDescription>
            </Field>
          ) : (
            <Field>
              <FieldLabel>{t("courses")}</FieldLabel>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={allCourses} onCheckedChange={(value) => setAllCourses(Boolean(value))} />
                {t("allCourses")}
              </label>
              {!allCourses ? (
                <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border p-2 sm:grid-cols-2">
                  {courseOptions.map((course) => (
                    <label key={course._id} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50">
                      <Checkbox
                        checked={picked.includes(course._id)}
                        onCheckedChange={(value) => setPicked((current) => (value ? [...current, course._id] : current.filter((id) => id !== course._id)))}
                      />
                      <span className="truncate">{course.title}</span>
                    </label>
                  ))}
                  {!courseOptions.length ? <p className="p-2 text-sm text-muted-foreground">{t("noCourses")}</p> : null}
                </div>
              ) : null}
            </Field>
          )}

          {custom ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {priced ? (
                <Field>
                  <FieldLabel htmlFor="sub-price">{billing === "MONTHLY" ? t("priceMonthly") : t("priceTotal")}</FieldLabel>
                  <Input id="sub-price" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} className="tabular-nums" />
                </Field>
              ) : null}
              <Field>
                <FieldLabel htmlFor="sub-starts">{t("startsOn")}</FieldLabel>
                <Input id="sub-starts" type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
              </Field>
              {billing !== "FOREVER" ? (
                <Field>
                  <FieldLabel htmlFor="sub-ends">{billing === "ONCE" ? t("endsOnRequired") : t("endsOn")}</FieldLabel>
                  <Input id="sub-ends" type="date" min={startsOn} value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
                </Field>
              ) : null}
            </div>
          ) : null}

          {installable && priceMinor ? (
            <div className="space-y-2 rounded-xl border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="flex-1 text-sm font-medium">{t("installments")}</p>
                {[2, 3, 4].map((count) => (
                  <Button key={count} size="xs" variant="outline" onClick={() => splitEvenly(count)}>
                    {t("splitInto", { count })}
                  </Button>
                ))}
                {split.length ? (
                  <Button size="xs" variant="ghost" onClick={() => setSplit([])}>
                    {t("noSplit")}
                  </Button>
                ) : null}
              </div>
              {split.length ? (
                <ul className="space-y-1.5">
                  {split.map((row, index) => (
                    <li key={row.key} className="flex items-center gap-2">
                      <span className="w-6 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                      <Input
                        type="date"
                        value={row.dueOn}
                        aria-label={t("dueOn")}
                        onChange={(event) => setSplit((current) => current.map((item) => (item.key === row.key ? { ...item, dueOn: event.target.value } : item)))}
                        className="h-8 flex-1"
                      />
                      <Input
                        inputMode="decimal"
                        value={row.amount}
                        aria-label={t("amount")}
                        onChange={(event) => setSplit((current) => current.map((item) => (item.key === row.key ? { ...item, amount: event.target.value } : item)))}
                        className="h-8 w-28 text-center tabular-nums"
                      />
                      <Button size="icon-sm" variant="ghost" aria-label={t("removeInstallment")} onClick={() => setSplit((current) => current.filter((item) => item.key !== row.key))}>
                        <IconTrash />
                      </Button>
                    </li>
                  ))}
                  {split.length < SUBSCRIPTION_LIMITS.installments ? (
                    <li>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() =>
                          setSplit((current) => [...current, { key: Date.now(), dueOn: addDaysTo(current[current.length - 1]?.dueOn ?? startsOn, 30), amount: "" }])
                        }
                      >
                        <IconPlus data-icon="inline-start" />
                        {t("addInstallment")}
                      </Button>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">{t("installmentsHint")}</p>
              )}
              {split.length ? (
                <p className={cn("text-xs tabular-nums", splitTotal === priceMinor ? "text-muted-foreground" : "text-destructive")}>
                  {t("splitTotal", { total: money(splitTotal, null), price: money(priceMinor, null) })}
                </p>
              ) : null}
            </div>
          ) : null}

          {manage && billing !== "FREE" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[8rem_1fr]">
              <Field>
                <FieldLabel htmlFor="sub-percent">{t("percent")}</FieldLabel>
                <Input id="sub-percent" inputMode="numeric" placeholder="0" value={percent} onChange={(event) => setPercent(event.target.value)} className="tabular-nums" />
              </Field>
              <Field>
                <FieldLabel htmlFor="sub-reason">{t("reason")}</FieldLabel>
                <Input id="sub-reason" value={reason} maxLength={SUBSCRIPTION_LIMITS.reason} placeholder={t("reasonPlaceholder")} onChange={(event) => setReason(event.target.value)} />
              </Field>
            </div>
          ) : null}

          {custom ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="sub-title">{t("name")}</FieldLabel>
                <Input id="sub-title" value={title} maxLength={SUBSCRIPTION_LIMITS.title} placeholder={t("namePlaceholder")} onChange={(event) => setTitle(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="sub-note">{billing === "FREE" ? t("noteRequired") : t("note")}</FieldLabel>
                <Input id="sub-note" value={note} maxLength={SUBSCRIPTION_LIMITS.reason} onChange={(event) => setNote(event.target.value)} />
              </Field>
            </div>
          ) : null}

          {summary ? <p className="rounded-xl bg-primary/[0.05] px-3 py-2 text-sm text-primary">{summary}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button onClick={submit} disabled={actions.create.isPending}>
            {actions.create.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
