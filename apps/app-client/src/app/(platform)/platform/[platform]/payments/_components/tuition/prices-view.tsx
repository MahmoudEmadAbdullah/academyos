"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconPlus, IconSchool, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useMoneyFormat, toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { usePlatformCourses } from "../../../courses/_hooks/use-platform-courses";
import { useStudentGroups } from "../../../students/_hooks/use-access";
import { type TuitionPrice, type TuitionPriceKind, useTuitionPriceActions, useTuitionPrices } from "../../_hooks/use-tuition";
import { TuitionSettingsCard } from "../subscriptions/tuition-settings-card";

type Choice = TuitionPriceKind | "NONE";

export function TuitionPricesView() {
  const t = useTranslations("tuition.prices");
  const prices = useTuitionPrices();
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();

  const byCourse = useMemo(() => {
    const map = new Map<string, { base: TuitionPrice | null; overrides: TuitionPrice[] }>();
    for (const price of prices.data?.prices ?? []) {
      if (!price.course) continue;
      const entry = map.get(price.course._id) ?? { base: null, overrides: [] };
      if (price.group) entry.overrides.push(price);
      else entry.base = price;
      map.set(price.course._id, entry);
    }
    return map;
  }, [prices.data]);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <TuitionSettingsCard />

      {prices.data && !prices.data.currency ? (
        <Alert>
          <AlertDescription>{t("noCurrency")}</AlertDescription>
        </Alert>
      ) : null}

      {prices.isPending || courses.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : prices.error || courses.error ? (
        <p className="text-sm text-destructive">{(prices.error ?? courses.error)?.message}</p>
      ) : !courses.data?.data.length ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconSchool className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {courses.data.data.map((course) => (
            <CoursePrice
              key={course._id}
              course={{ _id: course._id, name: course.title }}
              entry={byCourse.get(course._id) ?? { base: null, overrides: [] }}
              currency={prices.data?.currency ?? null}
              groups={(groups.data ?? []).map((row) => ({ _id: row._id, name: row.name }))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CoursePrice({
  course,
  entry,
  currency,
  groups,
}: {
  course: { _id: string; name: string };
  entry: { base: TuitionPrice | null; overrides: TuitionPrice[] };
  currency: string | null;
  groups: { _id: string; name: string }[];
}) {
  const t = useTranslations("tuition.prices");
  const money = useMoneyFormat();
  const actions = useTuitionPriceActions();
  const [adding, setAdding] = useState(false);
  const used = new Set(entry.overrides.map((row) => row.group?._id));

  return (
    <section className="rounded-2xl border border-primary/15 bg-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span aria-hidden="true" className="h-6 w-1 shrink-0 rounded-full bg-primary" />
        <h2 className="min-w-0 flex-1 basis-56 font-semibold">{course.name}</h2>
        <PriceEditor
          key={`${entry.base?._id ?? "none"}:${entry.base?.kind}:${entry.base?.amountMinor}`}
          current={entry.base}
          allowNone
          onSave={(kind, amountMinor) =>
            kind === "NONE"
              ? entry.base
                ? actions.remove.mutateAsync(entry.base._id)
                : Promise.resolve()
              : actions.save.mutateAsync({ course: course._id, group: null, kind, amountMinor: amountMinor! })
          }
        />
      </div>

      {entry.overrides.length || adding ? (
        <ul className="divide-y border-t border-primary/10 bg-primary/[0.02]">
          {entry.overrides.map((row) => (
            <li key={row._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 ps-9 text-sm">
              <span className="min-w-0 flex-1 basis-48 font-medium">{t("groupPrice", { group: row.group?.name ?? "—" })}</span>
              <span className="text-muted-foreground">
                {t(`kind.${row.kind}`)} · {money(row.amountMinor, currency)}
              </span>
              <Button variant="ghost" size="icon-sm" aria-label={t("removeGroup")} disabled={actions.remove.isPending} onClick={() => actions.remove.mutate(row._id)}>
                <IconTrash />
              </Button>
            </li>
          ))}
          {adding ? (
            <li className="px-4 py-2.5 ps-9">
              <GroupPriceForm
                groups={groups.filter((row) => !used.has(row._id))}
                onCancel={() => setAdding(false)}
                onSave={async (group, kind, amountMinor) => {
                  await actions.save.mutateAsync({ course: course._id, group, kind, amountMinor });
                  setAdding(false);
                }}
              />
            </li>
          ) : null}
        </ul>
      ) : null}
      {!adding && groups.length > used.size ? (
        <div className="border-t border-primary/10 px-4 py-2">
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <IconPlus data-icon="inline-start" />
            {t("addGroup")}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function PriceEditor({
  current,
  allowNone,
  onSave,
}: {
  current: TuitionPrice | null;
  allowNone: boolean;
  onSave: (kind: Choice, amountMinor: number | null) => Promise<unknown>;
}) {
  const t = useTranslations("tuition.prices");
  const [kind, setKind] = useState<Choice>(current?.kind ?? "NONE");
  const [amount, setAmount] = useState(current ? String(current.amountMinor / 100) : "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minor = kind === "NONE" ? null : toMinor(amount);
  const dirty = kind !== (current?.kind ?? "NONE") || (kind !== "NONE" && minor !== current?.amountMinor);

  const save = async () => {
    setError(null);
    if (kind !== "NONE" && minor === null) return setError(t("errors.amount"));
    setPending(true);
    try {
      await onSave(kind, minor);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("method")}>
        {((allowNone ? ["MONTHLY", "SESSION", "NONE"] : ["MONTHLY", "SESSION"]) as Choice[]).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={kind === value}
            onClick={() => setKind(value)}
            className={cn(
              "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
              kind === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`kind.${value}`)}
          </button>
        ))}
      </div>
      {kind !== "NONE" ? (
        <Input
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder={t("amount")}
          aria-label={t("amount")}
          className="h-8 w-28 text-center tabular-nums"
        />
      ) : null}
      {dirty ? (
        <Button size="sm" onClick={() => void save()} disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {t("save")}
        </Button>
      ) : null}
      {error ? <span className="basis-full text-xs text-destructive">{error}</span> : null}
    </div>
  );
}

function GroupPriceForm({
  groups,
  onCancel,
  onSave,
}: {
  groups: { _id: string; name: string }[];
  onCancel: () => void;
  onSave: (group: string, kind: TuitionPriceKind, amountMinor: number) => Promise<void>;
}) {
  const t = useTranslations("tuition.prices");
  const [group, setGroup] = useState(groups[0]?._id ?? "");
  const [kind, setKind] = useState<TuitionPriceKind>("MONTHLY");
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    const minor = toMinor(amount);
    if (!group) return setError(t("errors.group"));
    if (minor === null) return setError(t("errors.amount"));
    setPending(true);
    try {
      await onSave(group, kind, minor);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <NativeSelect value={group} onChange={(event) => setGroup(event.target.value)} className="h-8 w-auto min-w-44 text-sm" aria-label={t("group")}>
        {groups.map((row) => (
          <option key={row._id} value={row._id}>
            {row.name}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect value={kind} onChange={(event) => setKind(event.target.value as TuitionPriceKind)} className="h-8 w-auto text-sm" aria-label={t("method")}>
        <option value="MONTHLY">{t("kind.MONTHLY")}</option>
        <option value="SESSION">{t("kind.SESSION")}</option>
      </NativeSelect>
      <Input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={t("amount")} aria-label={t("amount")} className="h-8 w-28 text-center tabular-nums" />
      <Button size="sm" onClick={() => void save()} disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {t("save")}
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        {t("cancel")}
      </Button>
      {error ? <span className="basis-full text-xs text-destructive">{error}</span> : null}
    </div>
  );
}
