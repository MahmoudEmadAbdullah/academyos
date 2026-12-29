"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconAddressBook,
  IconAdjustments,
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconBrandWhatsapp,
  IconCash,
  IconCheck,
  IconChevronDown,
  IconFileSpreadsheet,
  IconList,
  IconPencil,
  IconPhone,
  IconPrinter,
  IconSearch,
  IconUserHeart,
  IconUsersGroup,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button, buttonVariants } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { identityColor } from "@/lib/utils/identity-color";
import { buildXlsx, downloadBlob, hexOf } from "@/lib/utils/xlsx";
import { type ReportColumn, type ReportFrame, tableSheet } from "@/lib/utils/xlsx-report";

import { printHtml } from "../../../exams/_hooks/paper-print";
import { type RosterStudent, STUDENT_NOTE_MAX, useSaveStudentNote, useStudentRoster } from "../../_hooks/use-student-roster";
import { type RosterPrintColumn, rosterDocument } from "./roster-print";

type Scope = "all" | "group" | "course" | "instructor";
type GuardianFilter = "" | "with" | "without" | "noConsent";
type Flag = "" | "missingPhone" | "unpaid" | "lowAttendance" | "new";
type Sort = "name" | "code" | "group" | "attendance" | "joined";
type ColumnKey = "phone" | "email" | "guardian" | "gphone" | "consent" | "groups" | "courses" | "attendance" | "fees" | "status" | "joined" | "sign" | "note";
type PresetKey = "full" | "contact" | "guardians" | "sign" | "finance";

const COLUMNS: ColumnKey[] = ["phone", "email", "guardian", "gphone", "consent", "groups", "courses", "attendance", "fees", "status", "joined", "sign", "note"];
const PRESETS: { key: PresetKey; icon: typeof IconList; columns: ColumnKey[] }[] = [
  { key: "full", icon: IconList, columns: ["phone", "guardian", "gphone", "groups", "courses", "attendance", "fees", "status", "note"] },
  { key: "contact", icon: IconPhone, columns: ["phone", "guardian", "gphone", "groups", "note"] },
  { key: "guardians", icon: IconUserHeart, columns: ["guardian", "gphone", "consent", "groups", "note"] },
  { key: "sign", icon: IconPencil, columns: ["groups", "sign", "note"] },
  { key: "finance", icon: IconCash, columns: ["groups", "fees", "gphone", "note"] },
];
const LOW_RATE = 0.75;

const localPhone = (value: string) => {
  const local = value.startsWith("+20") ? `0${value.slice(3)}` : value;
  return local.length === 11 ? `${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}` : local;
};
const maskedPhone = (value: string) => {
  const local = value.startsWith("+20") ? `0${value.slice(3)}` : value;
  return `${local.slice(0, 3)}•••••${local.slice(-3)}`;
};
const cairoMonth = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" }).format(new Date());
const rateTone = (rate: number | null) =>
  rate === null ? "text-muted-foreground" : rate >= 0.85 ? "text-emerald-600 dark:text-emerald-400" : rate >= 0.65 ? "text-amber-600" : "text-red-600 dark:text-red-400";
const rateBar = (rate: number | null) => (rate === null ? "" : rate >= 0.85 ? "bg-emerald-500" : rate >= 0.65 ? "bg-amber-400" : "bg-red-500");

const IDX_COL = "sticky start-0 w-10 min-w-10";
const NAME_COL = "sticky start-10 w-52 min-w-52 max-w-52";
const CODE_COL = "sticky start-62 w-[88px] min-w-[88px] border-e-2 border-e-primary/15";
const HEAD = "bg-[color-mix(in_oklab,var(--primary)_7%,var(--card))]";

export function RosterView() {
  const t = useTranslations("roster");
  const tg = useTranslations("guardians");
  const format = useFormatter();
  const locale = useLocale();
  const money = useMoneyFormat();
  const { platform, can } = usePlatform();
  const editable = can("PLATFORM_STUDENTS_WRITE");

  const [preset, setPreset] = useState<PresetKey | null>("full");
  const [columns, setColumns] = useState<Set<ColumnKey>>(() => new Set(PRESETS[0].columns));
  const [scope, setScope] = useState<Scope>("all");
  const [target, setTarget] = useState("");
  const [status, setStatus] = useState<"" | "active" | "suspended">("");
  const [guardianFilter, setGuardianFilter] = useState<GuardianFilter>("");
  const [flag, setFlag] = useState<Flag>("");
  const [sort, setSort] = useState<Sort>("name");
  const [byGroup, setByGroup] = useState(false);
  const [mask, setMask] = useState(false);
  const [search, setSearch] = useState("");
  const [full, setFull] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const roster = useStudentRoster({
    group: scope === "group" && target ? target : null,
    course: scope === "course" && target ? target : null,
    instructor: scope === "instructor" && target ? target : null,
    status: status || null,
  });
  const data = roster.data;

  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  const available = (key: ColumnKey) => (key === "attendance" ? Boolean(data?.withAttendance) : key === "fees" ? Boolean(data?.withFees) : true);
  const shown = COLUMNS.filter((key) => columns.has(key) && available(key));

  const targets =
    scope === "group"
      ? (data?.groups ?? [])
      : scope === "course"
        ? (data?.courses ?? []).map((row) => ({ id: row.id, name: row.title }))
        : scope === "instructor"
          ? (data?.instructors ?? [])
          : [];

  const month = cairoMonth();
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    const list = (data?.students ?? []).filter((row) => {
      if (term) {
        const phones = [row.phone, row.guardian?.phone].filter(Boolean).map((value) => `0${String(value).replace(/^\+20/, "")}`);
        const hit = row.name.toLowerCase().includes(term) || (row.code ?? "").includes(term) || (digits.length >= 3 && phones.some((value) => value.includes(digits)));
        if (!hit) return false;
      }
      if (guardianFilter === "with" && !row.guardian) return false;
      if (guardianFilter === "without" && row.guardian) return false;
      if (guardianFilter === "noConsent" && !(row.guardian && !row.guardian.consent)) return false;
      if (flag === "missingPhone" && row.phone && (!row.guardian || row.guardian.phone)) return false;
      if (flag === "unpaid" && !row.dueMinor) return false;
      if (flag === "lowAttendance" && !(row.attendance?.rate !== null && row.attendance?.rate !== undefined && row.attendance.rate < LOW_RATE)) return false;
      if (flag === "new" && !(row.joinedAt && row.joinedAt.slice(0, 7) === month)) return false;
      return true;
    });
    const by: Record<Sort, (a: RosterStudent, b: RosterStudent) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, locale),
      code: (a, b) => (a.code ?? "~").localeCompare(b.code ?? "~"),
      group: (a, b) => (a.groups[0]?.name ?? "~").localeCompare(b.groups[0]?.name ?? "~", locale) || a.name.localeCompare(b.name, locale),
      attendance: (a, b) => (a.attendance?.rate ?? 2) - (b.attendance?.rate ?? 2),
      joined: (a, b) => (b.joinedAt ?? "").localeCompare(a.joinedAt ?? ""),
    };
    return list.sort(by[sort]);
  }, [data, search, guardianFilter, flag, sort, locale, month]);

  const sections = useMemo(() => {
    if (!byGroup) return [{ key: "all", title: null as string | null, rows }];
    const order = (data?.groups ?? []).filter((group) => scope !== "group" || !target || group.id === target);
    const list = order.map((group) => ({ key: group.id, title: group.name as string | null, rows: rows.filter((row) => row.groups.some((one) => one.id === group.id)) }));
    const loose = rows.filter((row) => !row.groups.length);
    if (loose.length) list.push({ key: "none", title: t("noGroup"), rows: loose });
    return list.filter((section) => section.rows.length);
  }, [byGroup, rows, data, scope, target, t]);

  const withGuardian = rows.filter((row) => row.guardian).length;
  const missing = rows.filter((row) => !row.phone || (row.guardian && !row.guardian.phone)).length;
  const unpaid = rows.filter((row) => row.dueMinor).length;
  const suspended = rows.filter((row) => row.status === "suspended").length;

  const presetTitle = preset ? t(`presets.${preset}.title`) : t("presets.custom");
  const subject = scope !== "all" && target ? (targets.find((row) => row.id === target)?.name ?? null) : null;
  const heading = subject ? t("headingOf", { type: presetTitle, name: subject }) : t("heading", { type: presetTitle });
  const chips: { key: string; label: string; value: string; clear?: () => void }[] = [
    { key: "scope", label: t("context.scope"), value: subject ?? t("scope.all"), clear: subject ? () => (setScope("all"), setTarget("")) : undefined },
    { key: "type", label: t("context.type"), value: presetTitle },
    ...(status ? [{ key: "status", label: t("context.status"), value: t(`status.${status}`), clear: () => setStatus("") }] : []),
    ...(guardianFilter ? [{ key: "guardian", label: t("context.guardian"), value: t(`guardianFilter.${guardianFilter}`), clear: () => setGuardianFilter("") }] : []),
    ...(flag ? [{ key: "flag", label: t("context.flag"), value: t(`flags.${flag}`), clear: () => setFlag("") }] : []),
    ...(search.trim() ? [{ key: "search", label: t("context.search"), value: search.trim(), clear: () => setSearch("") }] : []),
    { key: "sort", label: t("context.sort"), value: t(`sorts.${sort}`) },
    ...(mask ? [{ key: "mask", label: t("context.print"), value: t("masked"), clear: () => setMask(false) }] : []),
  ];
  const printChips = chips.filter((chip) => chip.key !== "sort").map((chip) => `${chip.label}: ${chip.value}`);

  const pickPreset = (key: PresetKey) => {
    setPreset(key);
    setColumns(new Set(PRESETS.find((row) => row.key === key)!.columns));
  };
  const toggleColumn = (key: ColumnKey, on: boolean) => {
    const next = new Set(columns);
    if (on) next.add(key);
    else next.delete(key);
    setColumns(next);
    setPreset(PRESETS.find((row) => row.columns.length === next.size && row.columns.every((one) => next.has(one)))?.key ?? null);
  };

  const relation = (row: RosterStudent) => (row.guardian?.relation ? tg(`relations.${row.guardian.relation}`) : null);
  const text = (row: RosterStudent, key: ColumnKey, hide: boolean): string => {
    const phone = (value: string | null | undefined) => (value ? (hide ? maskedPhone(value) : localPhone(value)) : t("notRecorded"));
    switch (key) {
      case "phone":
        return phone(row.phone);
      case "email":
        return row.email ?? "—";
      case "guardian":
        return row.guardian ? `${row.guardian.name ?? "—"}${relation(row) ? ` (${relation(row)})` : ""}` : t("none");
      case "gphone":
        return row.guardian ? phone(row.guardian.phone) : "—";
      case "consent":
        return row.guardian ? (row.guardian.consent ? t("consent.yes") : row.guardian.optedOut ? t("consent.optedOut") : t("consent.no")) : "—";
      case "groups":
        return row.groups.map((group) => group.name).join("، ") || "—";
      case "courses":
        return row.allCourses ? t("allCourses") : row.courses.map((course) => course.name).join("، ") || "—";
      case "attendance":
        return row.attendance?.rate === null || row.attendance?.rate === undefined ? "—" : format.number(row.attendance.rate, { style: "percent" });
      case "fees":
        return row.dueMinor ? t("owes", { amount: money(row.dueMinor, data?.currency) }) : t("paid");
      case "status":
        return t(`status.${row.status}`);
      case "joined":
        return row.joinedAt ? format.dateTime(new Date(row.joinedAt), { dateStyle: "medium" }) : "—";
      case "sign":
        return "";
      case "note":
        return row.note ?? "";
    }
  };

  const print = () => {
    const printColumns: RosterPrintColumn[] = [
      { key: "idx", label: "#", width: "8mm", align: "center" },
      { key: "name", label: t("cols.student"), width: "46mm" },
      { key: "code", label: t("cols.code"), width: "19mm", align: "center" },
      ...shown.map((key) => ({
        key,
        label: t(`cols.${key}`),
        align: (["consent", "attendance", "fees", "status"].includes(key) ? "center" : "start") as "center" | "start",
        blank: key === "sign" || key === "note",
        width: key === "sign" ? "34mm" : key === "note" ? "58mm" : undefined,
      })),
    ];
    const doc = rosterDocument(
      printColumns,
      sections.map((section) => ({
        title: section.title,
        subtitle: section.title ? t("studentsCount", { count: section.rows.length }) : null,
        rows: section.rows.map((row, at) => ({
          idx: String(at + 1),
          name: row.name,
          code: row.code ?? "—",
          ...Object.fromEntries(shown.map((key) => [key, text(row, key, mask)])),
        })),
      })),
      {
        locale,
        platformName: platform.name,
        logoUrl: platform.logo?.fileUrl ?? null,
        primary: identityColor(),
        title: heading,
        chips: printChips,
        confidential: t("confidential"),
        printedOn: t("printedOn", { date: format.dateTime(new Date(), { dateStyle: "long" }) }),
        signature: t("signature"),
        stamp: t("stamp"),
        empty: t("empty.title"),
        pageOf: (page, total) => t("pageOf", { page, total }),
      },
    );
    void printHtml(doc);
  };

  const exportExcel = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const frame: ReportFrame = {
        rtl: locale !== "en",
        title: heading,
        subtitle: [platform.name, t("printedOn", { date: format.dateTime(new Date(), { dateStyle: "long" }) })].join("   •   "),
        chips: [...printChips, t("confidential")],
        primary: hexOf(identityColor()),
        footer: "&C&P / &N",
        taken: new Set(),
      };
      const sheetColumns: ReportColumn<RosterStudent & { at: number }>[] = [
        { header: "#", width: 5, kind: "muted", value: (row) => row.at + 1 },
        { header: t("cols.student"), width: 28, value: (row) => row.name },
        { header: t("cols.code"), width: 12, kind: "muted", value: (row) => row.code ?? "—" },
        ...shown.map(
          (key): ReportColumn<RosterStudent & { at: number }> =>
            key === "attendance"
              ? { header: t("cols.attendance"), width: 13, kind: "pct", bar: true, value: (row) => row.attendance?.rate ?? null }
              : key === "fees"
                ? { header: `${t("cols.fees")}${data?.currency ? ` (${data.currency})` : ""}`, width: 15, kind: "money", total: "sum", value: (row) => (row.dueMinor ?? 0) / 100 }
                : {
                    header: t(`cols.${key}`),
                    width: key === "note" ? 40 : key === "courses" || key === "groups" ? 30 : key === "sign" ? 18 : 18,
                    kind: ["joined", "email"].includes(key) ? "muted" : "text",
                    value: (row) => text(row, key, mask),
                  },
        ),
      ];
      const sheets = sections.map((section) =>
        tableSheet(
          frame,
          section.title ?? t("sheetName"),
          section.title ? `${heading} — ${section.title}` : heading,
          sheetColumns,
          section.rows.map((row, at) => ({ ...row, at })),
          t("empty.title"),
          t("total"),
        ),
      );
      downloadBlob(`${heading}.xlsx`.replace(/[\\/:*?"<>|]/g, "-"), await buildXlsx(sheets, { title: heading }));
    } catch {
      setExportError(t("excelFailed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void exportExcel()} disabled={!rows.length || exporting}>
            {exporting ? <Spinner data-icon="inline-start" /> : <IconFileSpreadsheet data-icon="inline-start" className="text-emerald-600" />}
            {t("excel")}
          </Button>
          <Button size="sm" onClick={print} disabled={!rows.length}>
            <IconPrinter data-icon="inline-start" />
            {t("print")}
          </Button>
        </div>
      </header>

      {exportError ? (
        <Alert variant="destructive">
          <AlertDescription>{exportError}</AlertDescription>
        </Alert>
      ) : null}

      <div role="radiogroup" aria-label={t("presets.label")} className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        {PRESETS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={preset === key}
            onClick={() => pickPreset(key)}
            className={cn(
              "rounded-2xl border bg-card px-4 py-3 text-start transition-[border-color,box-shadow]",
              preset === key ? "border-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_16%,transparent)]" : "hover:border-primary/40",
            )}
          >
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon className="size-4 text-primary" />
              {t(`presets.${key}.title`)}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t(`presets.${key}.hint`)}</span>
          </button>
        ))}
      </div>

      <div className="space-y-2.5 rounded-2xl border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("scope.label")}</span>
          {(["all", "group", "course", "instructor"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setScope(key);
                setTarget("");
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-[12.5px] whitespace-nowrap transition-colors",
                scope === key ? "border-primary bg-primary font-medium text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {t(`scope.${key}`)}
            </button>
          ))}
          {scope !== "all" ? (
            <NativeSelect value={target} onChange={(event) => setTarget(event.target.value)} className="h-8 w-auto min-w-52 rounded-full text-[13px]" aria-label={t(`scope.${scope}`)}>
              <option value="">{t("pick")}</option>
              {targets.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </NativeSelect>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("context.status")}>
            <option value="">{t("status.all")}</option>
            <option value="active">{t("status.active")}</option>
            <option value="suspended">{t("status.suspended")}</option>
          </NativeSelect>
          <NativeSelect value={guardianFilter} onChange={(event) => setGuardianFilter(event.target.value as GuardianFilter)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("context.guardian")}>
            <option value="">{t("guardianFilter.all")}</option>
            {(["with", "without", "noConsent"] as const).map((key) => (
              <option key={key} value={key}>
                {t(`guardianFilter.${key}`)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={flag} onChange={(event) => setFlag(event.target.value as Flag)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("context.flag")}>
            <option value="">{t("flags.none")}</option>
            {(["missingPhone", "unpaid", "lowAttendance", "new"] as const)
              .filter((key) => (key === "unpaid" ? data?.withFees : key === "lowAttendance" ? data?.withAttendance : true))
              .map((key) => (
                <option key={key} value={key}>
                  {t(`flags.${key}`)}
                </option>
              ))}
          </NativeSelect>
          <NativeSelect value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("context.sort")}>
            {(["name", "code", "group", "attendance", "joined"] as const)
              .filter((key) => key !== "attendance" || data?.withAttendance)
              .map((key) => (
                <option key={key} value={key}>
                  {t("sortOption", { name: t(`sorts.${key}`) })}
                </option>
              ))}
          </NativeSelect>
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 rounded-full text-[13px]")}>
              <IconAdjustments data-icon="inline-start" />
              {t("columnsCount", { count: shown.length + 2 })}
              <IconChevronDown data-icon="inline-end" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-60">
              {COLUMNS.filter(available).map((key) => (
                <DropdownMenuCheckboxItem key={key} checked={columns.has(key)} closeOnClick={false} onCheckedChange={(on) => toggleColumn(key, Boolean(on))}>
                  {t(`cols.${key}`)}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px]">
            <Switch checked={byGroup} onCheckedChange={setByGroup} />
            {t("byGroup")}
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px]">
            <Switch checked={mask} onCheckedChange={setMask} />
            {t("mask")}
          </label>
          <span className="flex-1" />
          <label className="relative">
            <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="h-8 w-64 rounded-full ps-8" />
          </label>
        </div>
      </div>

      {data?.truncated ? (
        <Alert>
          <AlertDescription>{t("truncated")}</AlertDescription>
        </Alert>
      ) : null}

      {roster.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : roster.error ? (
        <p className="text-sm text-destructive">{roster.error.message}</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Kpi label={t("kpi.students")} value={format.number(rows.length)} note={t("kpi.suspended", { count: suspended })} />
            <Kpi
              label={t("kpi.guardians")}
              value={rows.length ? format.number(withGuardian / rows.length, { style: "percent" }) : "—"}
              note={t("kpi.guardiansOf", { count: withGuardian, total: rows.length })}
            />
            <Kpi label={t("kpi.missing")} value={format.number(missing)} note={t("kpi.missingHint")} tone={missing ? "text-amber-600" : undefined} />
            {data?.withFees ? (
              <Kpi label={t("kpi.unpaid")} value={format.number(unpaid)} note={t("kpi.unpaidHint")} tone={unpaid ? "text-red-600 dark:text-red-400" : undefined} />
            ) : (
              <Kpi label={t("kpi.consent")} value={format.number(rows.filter((row) => row.guardian?.consent).length)} note={t("kpi.consentHint")} />
            )}
          </dl>

          <div className={cn(full ? "fixed inset-0 z-50 flex flex-col gap-3 bg-background p-3 sm:p-4" : "space-y-4")} {...(full ? { role: "dialog", "aria-modal": true, "aria-label": heading } : {})}>
            <section className="shrink-0 space-y-2.5 rounded-2xl border border-primary/15 bg-[color-mix(in_oklab,var(--primary)_3%,var(--card))] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 className="text-lg font-semibold">{heading}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{t("studentsCount", { count: rows.length })}</span>
                  {full ? (
                    <Button size="sm" className="rounded-full" onClick={() => setFull(false)}>
                      <IconArrowsMinimize data-icon="inline-start" />
                      {t("focus.exit")}
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => setFull(true)} disabled={!rows.length}>
                      <IconArrowsMaximize data-icon="inline-start" />
                      {t("focus.enter")}
                    </Button>
                  )}
                </div>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <li key={chip.key} className={cn("inline-flex items-center gap-1 rounded-full bg-primary/[0.08] py-1 text-[12.5px]", chip.clear ? "ps-3 pe-1" : "px-3")}>
                    <span className="text-muted-foreground">{chip.label}:</span>
                    <b className="max-w-72 truncate font-semibold">{chip.value}</b>
                    {chip.clear ? (
                      <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={t("context.clear", { name: chip.label })}
                        className="grid size-5 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <IconX className="size-3.5" />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>

            {!rows.length ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
                <IconAddressBook className="size-9 text-icon" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-medium">{t("empty.title")}</p>
                  <p className="max-w-sm text-sm text-muted-foreground">{t("empty.hint")}</p>
                </div>
              </div>
            ) : (
              <section className={cn("overflow-hidden rounded-2xl border border-primary/15 bg-card", full && "flex min-h-0 flex-1 flex-col")}>
                <div className={cn("overflow-auto", full ? "min-h-0 flex-1" : "max-h-[72vh]")}>
                  <table className="w-full border-separate border-spacing-0 text-sm [&_td+td]:border-s [&_td+td]:border-s-border [&_th+th]:border-s [&_th+th]:border-s-primary/10">
                    <thead className="sticky top-0 z-20 text-xs">
                      <tr>
                        <th className={cn(HEAD, IDX_COL, "z-30 border-b border-primary/10 px-2 py-2.5 text-center font-semibold text-muted-foreground")}>#</th>
                        <th className={cn(HEAD, NAME_COL, "z-30 border-b border-primary/10 px-3 py-2.5 text-start font-semibold")}>{t("cols.student")}</th>
                        <th className={cn(HEAD, CODE_COL, "z-30 border-b border-primary/10 px-2 py-2.5 text-center font-semibold")}>{t("cols.code")}</th>
                        {shown.map((key) => (
                          <th
                            key={key}
                            className={cn(HEAD, "border-b border-primary/10 px-3 py-2.5 font-semibold whitespace-nowrap", ["consent", "attendance", "fees", "status"].includes(key) ? "text-center" : "text-start")}
                          >
                            {t(`cols.${key}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sections.map((section) => (
                        <SectionRows
                          key={section.key}
                          title={section.title}
                          subtitle={section.title ? t("studentsCount", { count: section.rows.length }) : null}
                          span={shown.length + 3}
                        >
                          {section.rows.map((row, at) => (
                            <tr key={`${section.key}:${row.id}`} className="group">
                              <td className={cn(IDX_COL, "z-10 border-b bg-card px-2 py-2.5 text-center text-xs text-muted-foreground tabular-nums group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]")}>{at + 1}</td>
                              <td className={cn(NAME_COL, "z-10 border-b bg-card px-3 py-2 group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]")}>
                                <span className="block truncate font-medium" title={row.name}>
                                  {row.name}
                                </span>
                                {row.status === "suspended" && !shown.includes("status") ? <span className="text-[11px] text-red-600">{t("status.suspended")}</span> : null}
                              </td>
                              <td className={cn(CODE_COL, "z-10 border-b bg-card px-2 py-2 text-center text-xs text-muted-foreground tabular-nums group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]")}>
                                <span dir="ltr">{row.code ?? "—"}</span>
                              </td>
                              {shown.map((key) => (
                                <Fragment key={key}>{cell(key, row)}</Fragment>
                              ))}
                            </tr>
                          ))}
                        </SectionRows>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );

  function cell(column: ColumnKey, row: RosterStudent) {
    const base = "border-b px-3 py-2 group-hover:bg-[color-mix(in_oklab,var(--primary)_3%,var(--card))]";
    switch (column) {
      case "phone":
        return <td className={base}><PhoneCell value={row.phone} /></td>;
      case "gphone":
        return <td className={base}>{row.guardian ? <PhoneCell value={row.guardian.phone} /> : <span className="text-muted-foreground">—</span>}</td>;
      case "email":
        return (
          <td className={cn(base, "text-xs text-muted-foreground")} dir="ltr">
            {row.email ?? "—"}
          </td>
        );
      case "guardian":
        return (
          <td className={cn(base, "whitespace-nowrap")}>
            {row.guardian ? (
              <>
                <span className="font-medium">{row.guardian.name ?? "—"}</span>
                {relation(row) ? <span className="ms-1 text-xs text-muted-foreground">({relation(row)})</span> : null}
              </>
            ) : (
              <span className="text-xs font-medium text-red-600 dark:text-red-400">{t("none")}</span>
            )}
          </td>
        );
      case "consent":
        return (
          <td className={cn(base, "text-center")}>
            {row.guardian ? (
              <Badge tone={row.guardian.consent ? "ok" : "warn"}>{text(row, "consent", false)}</Badge>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </td>
        );
      case "groups":
        return (
          <td className={base}>
            <div className="flex flex-wrap gap-1">
              {row.groups.length ? row.groups.map((group) => <Badge key={group.id}>{group.name}</Badge>) : <span className="text-muted-foreground">—</span>}
            </div>
          </td>
        );
      case "courses":
        return (
          <td className={cn(base, "min-w-48")}>
            <div className="flex flex-wrap gap-1">
              {row.allCourses ? (
                <Badge tone="ok">{t("allCourses")}</Badge>
              ) : row.courses.length ? (
                row.courses.map((course) => (
                  <Badge key={course.id} tone="muted">
                    {course.name}
                  </Badge>
                ))
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>
          </td>
        );
      case "attendance": {
        const rate = row.attendance?.rate ?? null;
        return (
          <td className={cn(base, "min-w-32")}>
            <div className="flex items-center gap-2" title={t("attendanceHint")}>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className={cn("block h-full rounded-full", rateBar(rate))} style={{ width: `${(rate ?? 0) * 100}%` }} />
              </span>
              <span className={cn("w-10 text-end text-xs font-semibold tabular-nums", rateTone(rate))}>{rate === null ? "—" : format.number(rate, { style: "percent" })}</span>
            </div>
          </td>
        );
      }
      case "fees":
        return (
          <td className={cn(base, "text-center")}>
            <Badge tone={row.dueMinor ? "bad" : "ok"}>{text(row, "fees", false)}</Badge>
          </td>
        );
      case "status":
        return (
          <td className={cn(base, "text-center")}>
            <Badge tone={row.status === "active" ? "ok" : "bad"}>{t(`status.${row.status}`)}</Badge>
          </td>
        );
      case "joined":
        return <td className={cn(base, "text-xs text-muted-foreground tabular-nums")}>{text(row, "joined", false)}</td>;
      case "sign":
        return <td className={cn(base, "min-w-32")} />;
      case "note":
        return (
          <td className={cn(base, "min-w-56 max-w-72 py-1.5")}>
            <NoteCell student={row.id} name={row.name} value={row.note} editable={editable} />
          </td>
        );
    }
  }
}

function SectionRows({ title, subtitle, span, children }: { title: string | null; subtitle: string | null; span: number; children: React.ReactNode }) {
  return (
    <>
      {title ? (
        <tr>
          <td colSpan={span} className="border-b border-t-2 border-t-primary/20 bg-[color-mix(in_oklab,var(--primary)_6%,var(--card))] px-4 py-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <IconUsersGroup className="size-4 text-primary" />
              {title}
              {subtitle ? <span className="text-xs font-normal text-muted-foreground">{subtitle}</span> : null}
            </span>
          </td>
        </tr>
      ) : null}
      {children}
    </>
  );
}

function PhoneCell({ value }: { value: string | null }) {
  const t = useTranslations("roster");
  if (!value) return <span className="text-xs font-medium text-red-600 dark:text-red-400">{t("notRecorded")}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="tabular-nums" dir="ltr">
        {localPhone(value)}
      </span>
      <a href={`tel:${value}`} className="rounded-md p-0.5 text-muted-foreground transition-colors hover:text-primary" aria-label={t("call")} title={t("call")}>
        <IconPhone className="size-3.5" />
      </a>
      <a
        href={`https://wa.me/${value.replace(/\D/g, "")}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-md p-0.5 text-muted-foreground transition-colors hover:text-emerald-600"
        aria-label={t("whatsapp")}
        title={t("whatsapp")}
      >
        <IconBrandWhatsapp className="size-3.5" />
      </a>
    </span>
  );
}

function NoteCell({ student, name, value, editable }: { student: string; name: string; value: string | null; editable: boolean }) {
  const t = useTranslations("roster");
  const save = useSaveStudentNote();
  const [draft, setDraft] = useState(value ?? "");
  const [saved, setSaved] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  const [synced, setSynced] = useState(value);
  if (synced !== value && !focused) {
    setSynced(value);
    setDraft(value ?? "");
  }
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight}px`;
  }, [draft]);
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 1600);
    return () => window.clearTimeout(timer);
  }, [saved]);

  if (!editable) return <span className="text-xs whitespace-pre-wrap">{value || "—"}</span>;
  const commit = () => {
    if (draft.trim() === (value ?? "").trim()) return;
    save.mutate({ student, note: draft }, { onSuccess: () => setSaved(true) });
  };
  return (
    <div className="relative">
      <textarea
        ref={ref}
        rows={1}
        value={draft}
        maxLength={STUDENT_NOTE_MAX}
        placeholder={t("notePlaceholder")}
        aria-label={t("noteFor", { name })}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          commit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            setDraft(value ?? "");
            event.currentTarget.blur();
          }
        }}
        className={cn(
          "block w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 pe-6 text-xs leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/50",
          "hover:border-border focus:border-primary/40 focus:bg-card",
          save.isError && "border-destructive/50",
        )}
      />
      <span className="pointer-events-none absolute end-1.5 top-1.5">
        {save.isPending ? <Spinner className="size-3" /> : saved ? <IconCheck className="size-3.5 text-emerald-600" /> : null}
      </span>
      {save.isError ? <p className="px-2 text-[11px] text-destructive">{save.error.message}</p> : null}
    </div>
  );
}

function Badge({ tone = "primary", children }: { tone?: "primary" | "ok" | "bad" | "warn" | "muted"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap",
        tone === "primary" && "bg-primary/[0.08] text-foreground",
        tone === "ok" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        tone === "bad" && "bg-red-500/10 text-red-700 dark:text-red-400",
        tone === "warn" && "bg-amber-500/12 text-amber-700 dark:text-amber-400",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div className="rounded-2xl border bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-2xl font-semibold tabular-nums", tone)}>{value}</dd>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
