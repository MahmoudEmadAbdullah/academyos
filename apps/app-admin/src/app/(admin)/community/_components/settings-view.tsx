"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconArrowMerge, IconEye, IconEyeOff, IconPencil, IconPlus } from "@easy-edu/icons";

import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { type Category, POST_KINDS, type PostKind, type Tag, useCommunityActions, useCommunityTaxonomy } from "../_hooks/use-community";

export function SettingsView() {
  const t = useTranslations("community.settings");
  const locale = useLocale();
  const { can } = useAdmin();
  const canWrite = can("COMMUNITY_WRITE");
  const taxonomy = useCommunityTaxonomy();
  const [category, setCategory] = useState<Category | "new" | null>(null);
  const [tag, setTag] = useState<Tag | "new" | null>(null);
  const [merging, setMerging] = useState<Tag | null>(null);
  const name = (text: { ar: string; en: string }) => (locale === "ar" ? text.ar : text.en);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="overflow-hidden rounded-2xl border bg-card">
        <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">{t("categories")}</h2>
            <p className="text-xs text-muted-foreground">{t("categoriesHint")}</p>
          </div>
          {canWrite && (
            <Button size="sm" onClick={() => setCategory("new")}>
              <IconPlus />
              {t("newCategory")}
            </Button>
          )}
        </header>
        {taxonomy.isPending ? (
          <Skeleton className="m-5 h-40 rounded-xl" />
        ) : (
          <ul className="divide-y">
            {taxonomy.data?.categories.map((row) => (
              <li key={row._id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {name(row.name)}
                    <Badge variant="outline" bordered>
                      {t(`kinds.${row.kind}`)}
                    </Badge>
                    {row.staffOnly && <Badge>{t("staffOnly")}</Badge>}
                    {row.openToInactive && <Badge variant="success">{t("openToInactive")}</Badge>}
                    {row.hidden && (
                      <Badge variant="muted">
                        <IconEyeOff />
                        {t("hidden")}
                      </Badge>
                    )}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{name(row.description)}</p>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">{t("posts", { count: row.posts })}</span>
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs" dir="ltr">
                  {row.key}
                </code>
                {canWrite && (
                  <Button variant="ghost" size="icon-sm" aria-label={t("edit")} onClick={() => setCategory(row)}>
                    <IconPencil />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card">
        <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">{t("tags")}</h2>
            <p className="text-xs text-muted-foreground">{t("tagsHint")}</p>
          </div>
          {canWrite && (
            <Button size="sm" onClick={() => setTag("new")}>
              <IconPlus />
              {t("newTag")}
            </Button>
          )}
        </header>
        {!taxonomy.data?.tags.length ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("noTags")}</p>
        ) : (
          <ul className="divide-y">
            {taxonomy.data.tags.map((row) => (
              <li key={row._id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
                  {name(row.name)}
                  {row.hidden && <Badge variant="muted">{t("hidden")}</Badge>}
                </p>
                <span className="text-xs text-muted-foreground tabular-nums">{t("posts", { count: row.posts })}</span>
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs" dir="ltr">
                  {row.key}
                </code>
                {canWrite && (
                  <>
                    <Button variant="ghost" size="icon-sm" aria-label={t("merge")} title={t("merge")} onClick={() => setMerging(row)}>
                      <IconArrowMerge />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={t("edit")} onClick={() => setTag(row)}>
                      <IconPencil />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {category && <CategoryDialog category={category === "new" ? null : category} onClose={() => setCategory(null)} />}
      {tag && <TagDialog tag={tag === "new" ? null : tag} onClose={() => setTag(null)} />}
      {merging && <MergeDialog tag={merging} tags={taxonomy.data?.tags ?? []} onClose={() => setMerging(null)} />}
    </div>
  );
}

function CategoryDialog({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const t = useTranslations("community.settings");
  const { saveCategory } = useCommunityActions();
  const [key, setKey] = useState(category?.key ?? "");
  const [nameAr, setNameAr] = useState(category?.name.ar ?? "");
  const [nameEn, setNameEn] = useState(category?.name.en ?? "");
  const [descAr, setDescAr] = useState(category?.description.ar ?? "");
  const [descEn, setDescEn] = useState(category?.description.en ?? "");
  const [kind, setKind] = useState<PostKind>(category?.kind ?? "question");
  const [staffOnly, setStaffOnly] = useState(category?.staffOnly ?? false);
  const [openToInactive, setOpenToInactive] = useState(category?.openToInactive ?? false);
  const [hidden, setHidden] = useState(category?.hidden ?? false);
  const [order, setOrder] = useState(String(category?.order ?? 0));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category ? t("editCategory") : t("newCategory")}</DialogTitle>
          <DialogDescription>{t("categoryDialogHint")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field className="sm:col-span-2">
            <FieldLabel>{t("key")}</FieldLabel>
            <Input value={key} dir="ltr" disabled={Boolean(category)} onChange={(event) => setKey(event.target.value.toLowerCase())} placeholder="payments-help" />
          </Field>
          <Field>
            <FieldLabel>{t("nameAr")}</FieldLabel>
            <Input value={nameAr} onChange={(event) => setNameAr(event.target.value)} dir="rtl" />
          </Field>
          <Field>
            <FieldLabel>{t("nameEn")}</FieldLabel>
            <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} dir="ltr" />
          </Field>
          <Field>
            <FieldLabel>{t("descAr")}</FieldLabel>
            <Input value={descAr} onChange={(event) => setDescAr(event.target.value)} dir="rtl" />
          </Field>
          <Field>
            <FieldLabel>{t("descEn")}</FieldLabel>
            <Input value={descEn} onChange={(event) => setDescEn(event.target.value)} dir="ltr" />
          </Field>
          <Field>
            <FieldLabel>{t("kind")}</FieldLabel>
            <NativeSelect value={kind} onChange={(event) => setKind(event.target.value as PostKind)}>
              {POST_KINDS.map((value) => (
                <option key={value} value={value}>
                  {t(`kinds.${value}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel>{t("order")}</FieldLabel>
            <Input value={order} inputMode="numeric" dir="ltr" onChange={(event) => setOrder(event.target.value.replace(/[^\d-]/g, ""))} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={staffOnly} onCheckedChange={(value) => setStaffOnly(Boolean(value))} />
            {t("staffOnly")}
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <Switch checked={openToInactive} onCheckedChange={(value) => setOpenToInactive(Boolean(value))} />
            <span>
              {t("openToInactive")}
              <span className="block text-xs text-muted-foreground">{t("openToInactiveHint")}</span>
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={hidden} onCheckedChange={(value) => setHidden(Boolean(value))} />
            {hidden ? <IconEyeOff className="size-4 text-icon" /> : <IconEye className="size-4 text-icon" />}
            {t("hideCategory")}
          </label>
        </div>
        {saveCategory.error && <p className="text-sm text-destructive">{saveCategory.error.message}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={saveCategory.isPending}
            onClick={() =>
              saveCategory.mutate(
                { id: category?._id, key: category ? undefined : key, name: { ar: nameAr, en: nameEn }, description: { ar: descAr, en: descEn }, kind, staffOnly, openToInactive, hidden, order: Number(order) || 0 },
                { onSuccess: onClose },
              )
            }
          >
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TagDialog({ tag, onClose }: { tag: Tag | null; onClose: () => void }) {
  const t = useTranslations("community.settings");
  const { saveTag } = useCommunityActions();
  const [key, setKey] = useState(tag?.key ?? "");
  const [nameAr, setNameAr] = useState(tag?.name.ar ?? "");
  const [nameEn, setNameEn] = useState(tag?.name.en ?? "");
  const [hidden, setHidden] = useState(tag?.hidden ?? false);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tag ? t("editTag") : t("newTag")}</DialogTitle>
        </DialogHeader>
        <Field>
          <FieldLabel>{t("key")}</FieldLabel>
          <Input value={key} dir="ltr" disabled={Boolean(tag)} onChange={(event) => setKey(event.target.value.toLowerCase())} placeholder="bank-transfer" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t("nameAr")}</FieldLabel>
            <Input value={nameAr} onChange={(event) => setNameAr(event.target.value)} dir="rtl" />
          </Field>
          <Field>
            <FieldLabel>{t("nameEn")}</FieldLabel>
            <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} dir="ltr" />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={hidden} onCheckedChange={(value) => setHidden(Boolean(value))} />
          {t("hideTag")}
        </label>
        {saveTag.error && <p className="text-sm text-destructive">{saveTag.error.message}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={saveTag.isPending}
            onClick={() => saveTag.mutate({ id: tag?._id, key: tag ? undefined : key, name: { ar: nameAr, en: nameEn }, hidden, order: tag?.order ?? 0 }, { onSuccess: onClose })}
          >
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MergeDialog({ tag, tags, onClose }: { tag: Tag; tags: Tag[]; onClose: () => void }) {
  const t = useTranslations("community.settings");
  const locale = useLocale();
  const { mergeTag } = useCommunityActions();
  const [into, setInto] = useState("");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("mergeTitle")}</DialogTitle>
          <DialogDescription>{t("mergeHint", { name: locale === "ar" ? tag.name.ar : tag.name.en, count: tag.posts })}</DialogDescription>
        </DialogHeader>
        <NativeSelect value={into} onChange={(event) => setInto(event.target.value)}>
          <option value="">{t("mergePick")}</option>
          {tags
            .filter((row) => row.key !== tag.key)
            .map((row) => (
              <option key={row.key} value={row.key}>
                {locale === "ar" ? row.name.ar : row.name.en}
              </option>
            ))}
        </NativeSelect>
        {mergeTag.error && <p className="text-sm text-destructive">{mergeTag.error.message}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button disabled={!into || mergeTag.isPending} onClick={() => mergeTag.mutate({ from: tag.key, into }, { onSuccess: onClose })}>
            {t("merge")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
