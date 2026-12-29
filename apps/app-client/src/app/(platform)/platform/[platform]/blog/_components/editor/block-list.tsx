"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconAlertCircle,
  IconArrowDown,
  IconArrowUp,
  IconBlockquote,
  IconBrandYoutube,
  IconCode,
  IconHeading,
  IconHelpCircle,
  IconList,
  IconPhoto,
  IconPilcrow,
  IconPlus,
  IconSchool,
  IconSeparator,
  IconSpeakerphone,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { MediaPickerDialog } from "../../../courses/[course]/_components/media-picker-dialog";
import { usePlatformCourses } from "../../../courses/_hooks/use-platform-courses";
import { BLOG_LIMITS, type BlogBlock, type BlogBlockType, newBlockId } from "../../_hooks/use-blog";
import { InlineField } from "./inline-field";

const TYPES: { type: BlogBlockType; icon: typeof IconPilcrow }[] = [
  { type: "paragraph", icon: IconPilcrow },
  { type: "heading", icon: IconHeading },
  { type: "list", icon: IconList },
  { type: "image", icon: IconPhoto },
  { type: "video", icon: IconBrandYoutube },
  { type: "quote", icon: IconBlockquote },
  { type: "callout", icon: IconAlertCircle },
  { type: "course", icon: IconSchool },
  { type: "cta", icon: IconSpeakerphone },
  { type: "faq", icon: IconHelpCircle },
  { type: "code", icon: IconCode },
  { type: "divider", icon: IconSeparator },
];

const ICON = Object.fromEntries(TYPES.map((item) => [item.type, item.icon])) as Record<BlogBlockType, typeof IconPilcrow>;

export function emptyBlock(type: BlogBlockType): BlogBlock {
  const id = newBlockId();
  switch (type) {
    case "heading":
      return { id, type, level: 2, text: "" };
    case "list":
      return { id, type, items: [""], ordered: false };
    case "callout":
      return { id, type, tone: "info", text: "" };
    case "video":
      return { id, type, provider: "youtube", videoId: "" };
    case "faq":
      return { id, type, faq: [{ q: "", a: "" }] };
    case "cta":
      return { id, type, title: "", text: "", label: "", href: "" };
    default:
      return { id, type, text: "" } as BlogBlock;
  }
}

export function BlockList({
  blocks,
  onChange,
  disabled,
  site = false,
  uploadImage,
}: {
  blocks: BlogBlock[];
  onChange: (blocks: BlogBlock[]) => void;
  disabled?: boolean;
  site?: boolean;
  uploadImage?: (file: File) => Promise<{ ref: string; url: string }>;
}) {
  const t = useTranslations("blog.editor");
  const types = TYPES.filter((item) => !(site && item.type === "course"));

  const update = (index: number, next: BlogBlock) => onChange(blocks.map((block, position) => (position === index ? next : block)));
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    document.querySelector<HTMLElement>(`[data-block-id="${id}"] :is(textarea, input, select)`)?.focus();
  }, [blocks]);

  const insert = (index: number, type: BlogBlockType) => {
    if (blocks.length >= BLOG_LIMITS.blocks) return;
    const block = emptyBlock(type);
    focusNext.current = block.id;
    onChange([...blocks.slice(0, index), block, ...blocks.slice(index)]);
  };
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const remove = (index: number) => onChange(blocks.filter((_, position) => position !== index));

  return (
    <div className="space-y-2">
      {!disabled && blocks.length > 0 && <Inserter types={types} onPick={(type) => insert(0, type)} />}
      {blocks.map((block, index) => {
        const Icon = ICON[block.type] ?? IconPilcrow;
        return (
          <div key={block.id} data-block-id={block.id} className="space-y-2">
            <div className="group relative rounded-xl border bg-card p-3 transition-colors focus-within:border-primary/40">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-4" aria-hidden="true" />
                <span>{t(`type.${block.type}`)}</span>
                {!disabled && (
                  <div className="ms-auto flex gap-0.5 opacity-60 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <IconButton label={t("moveUp")} onClick={() => move(index, -1)} disabled={index === 0}>
                      <IconArrowUp className="size-4" />
                    </IconButton>
                    <IconButton label={t("moveDown")} onClick={() => move(index, 1)} disabled={index === blocks.length - 1}>
                      <IconArrowDown className="size-4" />
                    </IconButton>
                    <IconButton label={t("removeBlock")} onClick={() => remove(index)}>
                      <IconTrash className="size-4" />
                    </IconButton>
                  </div>
                )}
              </div>
              <BlockFields block={block} onChange={(next) => update(index, next)} disabled={disabled} uploadImage={uploadImage} site={site} />
            </div>
            {!disabled && index < blocks.length - 1 && <Inserter types={types} onPick={(type) => insert(index + 1, type)} />}
          </div>
        );
      })}
      {!disabled && <Inserter types={types} onPick={(type) => insert(blocks.length, type)} persistent open={blocks.length === 0} />}
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Inserter({
  types,
  onPick,
  open: initial = false,
  persistent = false,
}: {
  types: typeof TYPES;
  onPick: (type: BlogBlockType) => void;
  open?: boolean;
  persistent?: boolean;
}) {
  const t = useTranslations("blog.editor");
  const [open, setOpen] = useState(initial);

  if (!open && persistent) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed py-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
      >
        <IconPlus className="size-4" aria-hidden="true" />
        {t("addBlockEnd")}
      </button>
    );
  }

  if (!open) {
    return (
      <div className="group/ins flex h-6 items-center justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 rounded-full border bg-background px-2.5 py-0.5 text-xs text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus:opacity-100 group-hover/ins:opacity-100"
        >
          <IconPlus className="size-3.5" aria-hidden="true" />
          {t("addBlock")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border border-dashed p-2">
      {types.map(({ type, icon: Icon }) => (
        <button
          key={type}
          type="button"
          onClick={() => {
            onPick(type);
            setOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-muted"
        >
          <Icon className="size-4 text-icon" aria-hidden="true" />
          {t(`type.${type}`)}
        </button>
      ))}
      {!initial && (
        <Button type="button" variant="ghost" size="sm" className="ms-auto" onClick={() => setOpen(false)}>
          {t("cancel")}
        </Button>
      )}
    </div>
  );
}

function BlockFields({
  block,
  onChange,
  disabled,
  uploadImage,
  site,
}: {
  block: BlogBlock;
  onChange: (block: BlogBlock) => void;
  disabled?: boolean;
  uploadImage?: (file: File) => Promise<{ ref: string; url: string }>;
  site: boolean;
}) {
  const t = useTranslations("blog.editor");
  const set = (patch: Partial<BlogBlock>) => onChange({ ...block, ...patch });

  switch (block.type) {
    case "paragraph":
      return <InlineField value={block.text ?? ""} onChange={(text) => set({ text })} placeholder={t("paragraphPlaceholder")} rows={4} maxLength={BLOG_LIMITS.blockText} disabled={disabled} ariaLabel={t("type.paragraph")} />;

    case "heading":
      return (
        <div className="flex gap-2">
          <NativeSelect aria-label={t("level")} value={String(block.level ?? 2)} disabled={disabled} className="h-10 w-28" onChange={(event) => set({ level: Number(event.target.value) })}>
            <option value="2">{t("h2")}</option>
            <option value="3">{t("h3")}</option>
          </NativeSelect>
          <Input value={block.text ?? ""} disabled={disabled} maxLength={BLOG_LIMITS.title} placeholder={t("headingPlaceholder")} onChange={(event) => set({ text: event.target.value })} className={cn("font-semibold", block.level === 3 ? "text-base" : "text-lg")} />
        </div>
      );

    case "list":
      return (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={block.ordered === true} disabled={disabled} onCheckedChange={(ordered) => set({ ordered })} />
            {t("ordered")}
          </label>
          <InlineField
            value={(block.items ?? []).join("\n")}
            onChange={(value) => set({ items: value.split("\n") })}
            placeholder={t("listPlaceholder")}
            rows={4}
            disabled={disabled}
            ariaLabel={t("type.list")}
          />
          <p className="text-xs text-muted-foreground">{t("listHint")}</p>
        </div>
      );

    case "quote":
      return (
        <div className="space-y-2">
          <InlineField value={block.text ?? ""} onChange={(text) => set({ text })} placeholder={t("quotePlaceholder")} rows={2} disabled={disabled} ariaLabel={t("type.quote")} />
          <Input value={block.cite ?? ""} disabled={disabled} placeholder={t("citePlaceholder")} onChange={(event) => set({ cite: event.target.value })} />
        </div>
      );

    case "callout":
      return (
        <div className="space-y-2">
          <NativeSelect aria-label={t("tone")} value={block.tone ?? "info"} disabled={disabled} className="h-9 w-40" onChange={(event) => set({ tone: event.target.value })}>
            {["info", "tip", "warning"].map((tone) => (
              <option key={tone} value={tone}>
                {t(`tones.${tone}`)}
              </option>
            ))}
          </NativeSelect>
          <InlineField value={block.text ?? ""} onChange={(text) => set({ text })} rows={2} disabled={disabled} ariaLabel={t("type.callout")} />
        </div>
      );

    case "image":
      return (
        <div className="space-y-2">
          {block.url ? (
            <img src={block.url} alt={block.alt ?? ""} className="max-h-72 w-full rounded-lg bg-muted object-contain" />
          ) : (
            <div className="grid h-32 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">{t("noImage")}</div>
          )}
          {!disabled && <ImagePicker site={site} uploadImage={uploadImage} label={block.src ? t("changeImage") : t("chooseImage")} onPick={(ref, url) => set({ src: ref, url })} />}
          <Input value={block.alt ?? ""} disabled={disabled} maxLength={200} placeholder={t("altPlaceholder")} onChange={(event) => set({ alt: event.target.value })} />
          <Input value={block.caption ?? ""} disabled={disabled} maxLength={200} placeholder={t("captionPlaceholder")} onChange={(event) => set({ caption: event.target.value })} />
        </div>
      );

    case "video":
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <NativeSelect aria-label={t("provider")} value={block.provider ?? "youtube"} disabled={disabled} className="h-10 w-32" onChange={(event) => set({ provider: event.target.value })}>
              <option value="youtube">YouTube</option>
              <option value="vimeo">Vimeo</option>
            </NativeSelect>
            <Input dir="ltr" value={block.videoId ?? ""} disabled={disabled} placeholder={t("videoPlaceholder")} onChange={(event) => set({ videoId: event.target.value })} />
          </div>
          <Input value={block.caption ?? ""} disabled={disabled} maxLength={200} placeholder={t("captionPlaceholder")} onChange={(event) => set({ caption: event.target.value })} />
        </div>
      );

    case "code":
      return (
        <div className="space-y-2">
          <Input dir="ltr" value={block.language ?? ""} disabled={disabled} maxLength={30} placeholder={t("languagePlaceholder")} onChange={(event) => set({ language: event.target.value })} className="w-48" />
          <Textarea dir="ltr" value={block.text ?? ""} disabled={disabled} rows={6} maxLength={BLOG_LIMITS.blockText} onChange={(event) => set({ text: event.target.value })} className="font-mono text-sm" />
        </div>
      );

    case "course":
      return <CourseField block={block} disabled={disabled} onChange={onChange} />;

    case "cta":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Input className="sm:col-span-2" value={block.title ?? ""} disabled={disabled} maxLength={BLOG_LIMITS.title} placeholder={t("ctaTitle")} onChange={(event) => set({ title: event.target.value })} />
          <div className="sm:col-span-2">
            <InlineField value={block.text ?? ""} onChange={(text) => set({ text })} rows={2} placeholder={t("ctaText")} disabled={disabled} ariaLabel={t("ctaText")} />
          </div>
          <Input value={block.label ?? ""} disabled={disabled} maxLength={60} placeholder={t("ctaLabel")} onChange={(event) => set({ label: event.target.value })} />
          <Input dir="ltr" value={block.href ?? ""} disabled={disabled} placeholder="/courses" onChange={(event) => set({ href: event.target.value })} />
        </div>
      );

    case "faq":
      return (
        <div className="space-y-3">
          {(block.faq ?? []).map((item, index) => (
            <div key={index} className="space-y-2 rounded-lg bg-muted/40 p-2.5">
              <div className="flex gap-2">
                <Input
                  value={item.q}
                  disabled={disabled}
                  maxLength={BLOG_LIMITS.title}
                  placeholder={t("question")}
                  onChange={(event) => set({ faq: (block.faq ?? []).map((row, position) => (position === index ? { ...row, q: event.target.value } : row)) })}
                />
                {!disabled && (
                  <IconButton label={t("removeQuestion")} onClick={() => set({ faq: (block.faq ?? []).filter((_, position) => position !== index) })}>
                    <IconTrash className="size-4" />
                  </IconButton>
                )}
              </div>
              <InlineField
                value={item.a}
                rows={2}
                disabled={disabled}
                placeholder={t("answer")}
                ariaLabel={t("answer")}
                onChange={(a) => set({ faq: (block.faq ?? []).map((row, position) => (position === index ? { ...row, a } : row)) })}
              />
            </div>
          ))}
          {!disabled && (
            <Button type="button" variant="outline" size="sm" onClick={() => set({ faq: [...(block.faq ?? []), { q: "", a: "" }] })}>
              <IconPlus data-icon="inline-start" />
              {t("addQuestion")}
            </Button>
          )}
        </div>
      );

    case "divider":
      return <hr className="my-2" />;

    default:
      return null;
  }
}

export function ImagePicker({
  site,
  uploadImage,
  label,
  onPick,
}: {
  site: boolean;
  uploadImage?: (file: File) => Promise<{ ref: string; url: string }>;
  label: string;
  onPick: (ref: string, url: string | null) => void;
}) {
  const t = useTranslations("blog.editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (site || uploadImage) {
    return (
      <div className="space-y-1">
        <label className={cn("inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted", busy && "pointer-events-none opacity-60")}>
          <IconPhoto className="size-4" aria-hidden="true" />
          {busy ? t("uploading") : label}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file || !uploadImage) return;
              setBusy(true);
              setError(null);
              try {
                const result = await uploadImage(file);
                onPick(result.ref, result.url);
              } catch (cause) {
                setError((cause as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  return <MediaPickerDialog kind="IMAGE" label={label} onPick={(media) => onPick(`media://${media.scid}`, media.fileUrl ?? null)} />;
}

function CourseField({ block, onChange, disabled }: { block: BlogBlock; onChange: (block: BlogBlock) => void; disabled?: boolean }) {
  const t = useTranslations("blog.editor");
  const courses = usePlatformCourses({ limit: 100 });

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <NativeSelect aria-label={t("course")} value={block.course ?? ""} disabled={disabled} className="h-10" onChange={(event) => onChange({ ...block, course: event.target.value })}>
        <option value="">{t("chooseCourse")}</option>
        {courses.data?.data.map((course) => (
          <option key={course._id} value={course._id}>
            {course.title}
          </option>
        ))}
      </NativeSelect>
      <Input value={block.label ?? ""} disabled={disabled} maxLength={60} placeholder={t("courseLabel")} onChange={(event) => onChange({ ...block, label: event.target.value })} />
      <p className="text-xs text-muted-foreground sm:col-span-2">{t("courseHint")}</p>
    </div>
  );
}
