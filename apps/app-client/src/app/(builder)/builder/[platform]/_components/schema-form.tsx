"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconChevronDown } from "@easy-edu/icons";
import { cn } from "cn";

import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import type { WidgetField } from "@/lib/types/platforms";
import { CoursesField, MenuField, OffersField } from "./pickers/picker-fields";
import { BlogCategoryField, BlogPostsField } from "./pickers/blog-fields";
import { MediaField } from "./pickers/media-field";
import { InstructorsField } from "./pickers/instructors-field";
import { CategoriesField, CourseCategoryField } from "./pickers/categories-field";

type Values = Record<string, unknown>;

const QUIET_MS = 600;

type Tab = "content" | "style";
type Group = "text" | "media" | "items" | "options" | "colors" | "layout";

const LAYOUT_KEY = /(column|align|layout|size|style|variant|position|padding|spacing|gap|radius|height|width|theme|background|bg|sticky|shape|ratio)/i;

function placeOf(name: string, field: WidgetField): { tab: Tab; group: Group } {
  if (field.type === "color") return { tab: "style", group: "colors" };
  if ((field.type === "select" || field.type === "number" || field.type === "boolean") && LAYOUT_KEY.test(name)) {
    return { tab: "style", group: "layout" };
  }
  if (field.type === "media") return { tab: "content", group: "media" };
  if (field.type === "courses" || field.type === "menu" || field.type === "payment-methods" || field.type === "plans" || field.type === "offers" || field.type === "blog-posts" || field.type === "blog-category" || field.type === "instructors" || field.type === "categories" || field.type === "course-category" || field.type === "schedule") return { tab: "content", group: "items" };
  if (field.type === "boolean" || field.type === "select" || field.type === "number") return { tab: "content", group: "options" };
  return { tab: "content", group: "text" };
}

const GROUP_ORDER: Group[] = ["text", "media", "items", "options", "layout", "colors"];

interface Props {
  schema: Record<string, WidgetField>;
  values: Values;
  disabled?: boolean;
  onCommit: (values: Values) => void;
}

export function SchemaForm({ schema, values, disabled, onCommit }: Props) {
  const t = useTranslations("theme");
  const fields = Object.entries(schema);

  const placed = fields.map(([name, field]) => ({ name, field, ...placeOf(name, field) }));
  const tabs = (["content", "style"] as const).filter((id) => placed.some((item) => item.tab === id));
  const [tab, setTab] = useState<Tab>("content");
  const activeTab = tabs.includes(tab) ? tab : (tabs[0] ?? "content");

  const [draft, setDraft] = useState<Values>(values);
  const [typing, setTyping] = useState(false);

  const commitRef = useRef(onCommit);
  useEffect(() => {
    commitRef.current = onCommit;
  });

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Values | null>(null);

  // Flush on unmount, otherwise the last edit is lost when switching sections.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (pending.current) commitRef.current(pending.current);
    },
    [],
  );

  const [lastValues, setLastValues] = useState(values);
  if (values !== lastValues) {
    setLastValues(values);
    if (!typing) setDraft(values);
  }

  if (!fields.length) {
    return <p className="px-1 py-3 text-xs text-muted-foreground">{t("noSettings")}</p>;
  }

  const commit = (next: Values) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    setTyping(false);
    setDraft(next);
    onCommit(next);
  };

  const schedule = (next: Values) => {
    setDraft(next);
    setTyping(true);
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      const value = pending.current;
      pending.current = null;
      setTyping(false);
      if (value) commitRef.current(value);
    }, QUIET_MS);
  };

  const shown = (field: WidgetField) => {
    const rule = field.showWhen;
    if (!rule) return true;
    const value = draft[rule.field] ?? schema[rule.field]?.default;
    if (rule.equals !== undefined) return value === rule.equals;
    if (rule.not !== undefined) return value !== rule.not;
    return true;
  };
  const groups = GROUP_ORDER.map((id) => ({ id, items: placed.filter((item) => item.tab === activeTab && item.group === id && shown(item.field)) })).filter(
    (group) => group.items.length > 0,
  );

  const rows = (items: typeof placed) =>
    items.map(({ name, field }) => (
      <FieldRow
        key={name}
        name={name}
        field={field}
        value={draft[name]}
        disabled={disabled}
        onChange={(value) => schedule({ ...draft, [name]: value })}
        onCommit={(value) => commit({ ...draft, [name]: value })}
      />
    ));

  return (
    <div>
      {tabs.length > 1 && (
        <div role="tablist" className="-mx-3 -mt-3 mb-1 flex gap-1 border-b px-3">
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px border-b-2 px-3 py-2.5 text-[13px] transition-colors",
                activeTab === id
                  ? "border-primary font-semibold text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t(id === "content" ? "tabContent" : "tabStyle")}
            </button>
          ))}
        </div>
      )}

      {groups.length === 1 ? (
        <div className="space-y-3.5 pt-3">{rows(groups[0].items)}</div>
      ) : (
        groups.map((group) => (
          <details key={group.id} open className="group/fields -mx-3 border-b last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
              {t(`fieldGroup.${group.id}`)}
              <IconChevronDown className="size-4 text-muted-foreground transition-transform group-open/fields:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3.5 px-3 pb-4">{rows(group.items)}</div>
          </details>
        ))
      )}
    </div>
  );
}

function FieldRow({
  name,
  field,
  value,
  disabled,
  onChange,
  onCommit,
}: {
  name: string;
  field: WidgetField;
  value: unknown;
  disabled?: boolean;
  onChange: (value: unknown) => void;
  onCommit: (value: unknown) => void;
}) {
  const id = `field-${name}`;
  const label = field.label || name;

  if (field.type === "boolean" || field.type === "payment-methods" || field.type === "plans" || field.type === "schedule") {
    return (
      <div className="space-y-1">
        <label className="flex items-center justify-between gap-3 py-0.5 text-sm font-medium" htmlFor={id}>
          {label}
          <Switch
            id={id}
            disabled={disabled}
            checked={value === true}
            onCheckedChange={(checked) => onCommit(checked === true)}
          />
        </label>
        {field.help && <p className="text-[11px] text-muted-foreground">{field.help}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[11px] font-semibold tracking-wide text-muted-foreground">
        {label}
        {field.required && <span className="text-destructive"> *</span>}
      </label>

      {field.type === "courses" ? (
        <CoursesField value={value} max={field.max} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "offers" ? (
        <OffersField value={value} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "blog-posts" ? (
        <BlogPostsField value={value} max={field.max} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "instructors" ? (
        <InstructorsField value={value} max={field.max} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "categories" ? (
        <CategoriesField value={value} max={field.max} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "course-category" ? (
        <CourseCategoryField id={id} value={value} emptyLabel={field.emptyLabel} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "blog-category" ? (
        <BlogCategoryField id={id} value={value} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "media" ? (
        <MediaField value={value} accept={field.accept} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "menu" ? (
        <MenuField value={value} disabled={disabled} onCommit={onCommit} />
      ) : field.type === "select" && isSegmentable(field) ? (
        <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1">
          {field.options?.map((option) => {
            const on = String(value ?? "") === String(option);
            return (
              <button
                key={String(option)}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => onCommit(on && !field.required ? "" : option)}
                className={cn(
                  "truncate rounded-lg px-2 py-1.5 text-[13px] transition-colors disabled:opacity-50",
                  on ? "bg-background font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {field.optionLabels?.[String(option)] ?? String(option)}
              </button>
            );
          })}
        </div>
      ) : field.type === "select" ? (
        <NativeSelect
          id={id}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => {
            const raw = event.target.value;
            const match = field.options?.find((option) => String(option) === raw);
            onCommit(match ?? raw);
          }}
        >
          <option value="">—</option>
          {field.options?.map((option) => (
            <option key={String(option)} value={String(option)}>
              {field.optionLabels?.[String(option)] ?? String(option)}
            </option>
          ))}
        </NativeSelect>
      ) : field.type === "textarea" ? (
        <Textarea
          id={id}
          rows={3}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onCommit(event.target.value)}
        />
      ) : field.type === "number" ? (
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          disabled={disabled}
          value={value === undefined || value === null ? "" : String(value)}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => {
            const raw = event.target.value.trim();
            if (!raw) return onCommit(undefined);
            const parsed = Number(raw);
            onCommit(Number.isNaN(parsed) ? undefined : parsed);
          }}
        />
      ) : field.type === "color" ? (
        <div className="flex items-center gap-2 rounded-lg border border-input ps-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <span
            className="relative size-5 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10"
            style={{ background: isHex(value) ? String(value) : "transparent" }}
          >
            <input
              id={id}
              type="color"
              disabled={disabled}
              aria-label={label}
              className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              value={isHex(value) ? String(value) : "#0e6f68"}
              onChange={(event) => onChange(event.target.value)}
              onBlur={(event) => onCommit(event.target.value)}
            />
          </span>

          <Input
            dir="ltr"
            disabled={disabled}
            aria-label={label}
            className="h-8 border-0 px-0 focus-visible:border-0 focus-visible:ring-0"
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            onBlur={(event) => onCommit(event.target.value)}
          />
        </div>
      ) : (
        <Input
          id={id}
          dir={field.type === "url" || field.ltr ? "ltr" : undefined}
          disabled={disabled}
                    value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onCommit(event.target.value)}
        />
      )}

      {field.help && field.type !== "courses" && (
        <p className="text-[11px] text-muted-foreground">{field.help}</p>
      )}
    </div>
  );
}

const isSegmentable = (field: WidgetField): boolean => {
  const options = field.options ?? [];
  if (options.length < 2 || options.length > 4) return false;
  const longest = Math.max(...options.map((option) => (field.optionLabels?.[String(option)] ?? String(option)).length));
  return longest * options.length <= 30;
};

const isHex = (value: unknown): boolean =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
