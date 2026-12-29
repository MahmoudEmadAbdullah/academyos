"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconEyeOff, IconFolders, IconPencil, IconPlus, IconTrash, IconUserEdit } from "@easy-edu/icons";
import { useBlogImageUpload, useBlogScope } from "../_hooks/blog-scope";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { ApiError } from "@/lib/apis/graphql-client";

import { BLOG_LIMITS, BLOG_LOCALES, type BlogAuthor, type BlogCategory, useBlogTaxonomy, useTaxonomyMutation } from "../_hooks/use-blog";
import { ImagePicker } from "./editor/block-list";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function CategoriesView({ site = true }: { site?: boolean }) {
  const t = useTranslations("blog.categories");
  const tb = useTranslations("blog");
  const { can } = useBlogScope();
  const editable = can("PLATFORM_BLOG_WRITE");
  const [locale, setLocale] = useState<string>("ar");
  const taxonomy = useBlogTaxonomy(locale);
  const [editing, setEditing] = useState<BlogCategory | "new" | null>(null);
  const [moving, setMoving] = useState<BlogCategory | null>(null);
  const remove = useTaxonomyMutation<{ id: string }>("deleteCategory");
  const categories = taxonomy.data?.categories ?? [];

  const drop = (category: BlogCategory) => {
    if (!window.confirm(t("confirmDelete", { name: category.name }))) return;
    remove.mutate(
      { id: category.id },
      {
        onError: (error) => {
          if (error instanceof ApiError && error.code === "BLOG_CATEGORY_NOT_EMPTY") setMoving(category);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <NativeSelect aria-label={tb("language")} value={locale} className="h-9 w-32" onChange={(event) => setLocale(event.target.value)}>
          {BLOG_LOCALES.map((code) => (
            <option key={code} value={code}>
              {tb(`locale.${code}`)}
            </option>
          ))}
        </NativeSelect>
        {editable && (
          <Button onClick={() => setEditing("new")}>
            <IconPlus data-icon="inline-start" />
            {t("add")}
          </Button>
        )}
      </div>
      {remove.error && !(remove.error instanceof ApiError && remove.error.code === "BLOG_CATEGORY_NOT_EMPTY") && <p className="text-sm text-destructive">{remove.error.message}</p>}

      {taxonomy.isPending ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconFolders className="size-9 text-icon" aria-hidden="true" />
          <p className="font-medium">{t("empty")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {category.name}
                  {category.hidden && <IconEyeOff className="size-4 text-muted-foreground" aria-label={t("hidden")} />}
                </p>
                <p className="truncate text-xs text-muted-foreground" dir="auto">
                  /blog/category/{category.slug} · {t("posts", { count: category.postsCount })}
                </p>
              </div>
              {editable && (
                <div className="flex gap-1">
                  <Button size="icon-sm" variant="ghost" aria-label={t("edit")} onClick={() => setEditing(category)}>
                    <IconPencil />
                  </Button>
                  <Button size="icon-sm" variant="ghost" aria-label={t("delete")} disabled={remove.isPending} onClick={() => drop(category)}>
                    <IconTrash />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && <CategoryDialog category={editing === "new" ? null : editing} site={site} locale={locale} onClose={() => setEditing(null)} />}
      {moving && <MoveDialog from={moving} categories={categories.filter((row) => row.id !== moving.id)} onClose={() => setMoving(null)} />}
    </div>
  );
}

function CategoryDialog({ category, onClose, site, locale }: { category: BlogCategory | null; onClose: () => void; site: boolean; locale?: string }) {
  const t = useTranslations("blog.categories");
  const save = useTaxonomyMutation<{ input: Record<string, unknown> }>("saveCategory");
  const [form, setForm] = useState({
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    hidden: category?.hidden ?? false,
    seoTitle: category?.seoTitle ?? "",
    seoDescription: category?.seoDescription ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const submit = () =>
    save.mutate(
      {
        input: {
          id: category?.id ?? null,
          name: form.name,
          slug: form.slug || null,
          description: form.description,
          hidden: form.hidden,
          seoTitle: form.seoTitle || null,
          seoDescription: form.seoDescription || null,
          ...(site ? { locale: category?.locale ?? locale } : {}),
        },
      },
      { onSuccess: onClose },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category ? t("editTitle") : t("addTitle")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label={t("name")}>
            <Input value={form.name} maxLength={BLOG_LIMITS.categoryName} onChange={(event) => set({ name: event.target.value })} />
          </Field>
          <Field label={t("slug")} hint={t("slugHint")}>
            <Input dir="ltr" value={form.slug} maxLength={BLOG_LIMITS.slug} onChange={(event) => set({ slug: event.target.value })} />
          </Field>
          <Field label={t("description")}>
            <Textarea value={form.description} rows={3} maxLength={BLOG_LIMITS.categoryDescription} onChange={(event) => set({ description: event.target.value })} />
          </Field>
          <Field label={t("seoTitle")}>
            <Input value={form.seoTitle} maxLength={BLOG_LIMITS.seoTitle} onChange={(event) => set({ seoTitle: event.target.value })} />
          </Field>
          <Field label={t("seoDescription")}>
            <Textarea value={form.seoDescription} rows={2} maxLength={BLOG_LIMITS.seoDescription} onChange={(event) => set({ seoDescription: event.target.value })} />
          </Field>
          <label className="flex items-center justify-between gap-2 text-sm">
            <span>
              {t("hide")}
              <span className="block text-xs text-muted-foreground">{t("hideHint")}</span>
            </span>
            <Switch checked={form.hidden} onCheckedChange={(hidden) => set({ hidden })} />
          </label>
          {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button disabled={save.isPending || !form.name.trim()} onClick={submit}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MoveDialog({ from, categories, onClose }: { from: BlogCategory; categories: BlogCategory[]; onClose: () => void }) {
  const t = useTranslations("blog.categories");
  const move = useTaxonomyMutation<{ from: string; to: string | null }>("moveCategory");
  const remove = useTaxonomyMutation<{ id: string }>("deleteCategory");
  const [to, setTo] = useState("");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("moveTitle", { name: from.name })}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{t("moveHint")}</p>
        <NativeSelect value={to} className="h-9 w-full" onChange={(event) => setTo(event.target.value)} aria-label={t("moveTo")}>
          <option value="">{t("noCategory")}</option>
          {categories.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </NativeSelect>
        {(move.error ?? remove.error) && <p className="text-sm text-destructive">{(move.error ?? remove.error)?.message}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={move.isPending || remove.isPending}
            onClick={() =>
              move.mutate({ from: from.id, to: to || null }, { onSuccess: () => remove.mutate({ id: from.id }, { onSuccess: onClose }) })
            }
          >
            {t("moveAndDelete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AuthorsView({ site = true }: { site?: boolean }) {
  const uploadImage = useBlogImageUpload();
  const t = useTranslations("blog.authors");
  const { can } = useBlogScope();
  const editable = can("PLATFORM_BLOG_WRITE");
  const taxonomy = useBlogTaxonomy();
  const [editing, setEditing] = useState<BlogAuthor | "new" | null>(null);
  const remove = useTaxonomyMutation<{ id: string }>("deleteAuthor");
  const authors = taxonomy.data?.authors ?? [];

  return (
    <div className="space-y-4">
      {editable && (
        <div className="flex justify-end">
          <Button onClick={() => setEditing("new")}>
            <IconPlus data-icon="inline-start" />
            {t("add")}
          </Button>
        </div>
      )}
      {remove.error && <p className="text-sm text-destructive">{remove.error.message}</p>}

      {taxonomy.isPending ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : authors.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconUserEdit className="size-9 text-icon" aria-hidden="true" />
          <p className="font-medium">{t("empty")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {authors.map((author) => (
            <li key={author.id} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
              {author.avatarUrl ? (
                <img src={author.avatarUrl} alt="" className="size-12 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{author.name.charAt(0)}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{author.name}</p>
                {author.title && <p className="text-sm text-muted-foreground">{author.title}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{t("posts", { count: author.postsCount })}</p>
              </div>
              {editable && (
                <div className="flex gap-1">
                  <Button size="icon-sm" variant="ghost" aria-label={t("edit")} onClick={() => setEditing(author)}>
                    <IconPencil />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={t("delete")}
                    disabled={remove.isPending}
                    onClick={() => window.confirm(t("confirmDelete", { name: author.name })) && remove.mutate({ id: author.id })}
                  >
                    <IconTrash />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && <AuthorDialog author={editing === "new" ? null : editing} site={site} uploadImage={uploadImage} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AuthorDialog({ author, onClose, site, uploadImage }: { author: BlogAuthor | null; onClose: () => void; site: boolean; uploadImage?: (file: File) => Promise<{ ref: string; url: string }> }) {
  const t = useTranslations("blog.authors");
  const save = useTaxonomyMutation<{ input: Record<string, unknown> }>("saveAuthor");
  const [form, setForm] = useState({
    name: author?.name ?? "",
    slug: author?.slug ?? "",
    title: author?.title ?? "",
    bio: author?.bio ?? "",
    avatar: author?.avatar ?? null,
    avatarUrl: author?.avatarUrl ?? null,
    links: author?.links.length ? author.links : [{ label: "", href: "" }],
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const submit = () =>
    save.mutate(
      {
        input: {
          id: author?.id ?? null,
          name: form.name,
          slug: form.slug || null,
          title: form.title,
          bio: form.bio,
          avatar: form.avatar,
          links: form.links.filter((link) => link.label.trim() && link.href.trim()),
        },
      },
      { onSuccess: onClose },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{author ? t("editTitle") : t("addTitle")}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <div className="flex items-center gap-3">
            {form.avatarUrl ? (
              <img src={form.avatarUrl} alt="" className="size-14 rounded-full object-cover" />
            ) : (
              <span className="grid size-14 place-items-center rounded-full bg-muted text-lg">{form.name.charAt(0) || "؟"}</span>
            )}
            <ImagePicker site={site} uploadImage={uploadImage} label={form.avatar ? t("changeAvatar") : t("chooseAvatar")} onPick={(ref, url) => set({ avatar: ref, avatarUrl: url })} />
          </div>
          <Field label={t("name")}>
            <Input value={form.name} maxLength={BLOG_LIMITS.authorName} onChange={(event) => set({ name: event.target.value })} />
          </Field>
          <Field label={t("jobTitle")}>
            <Input value={form.title} maxLength={BLOG_LIMITS.authorTitle} placeholder={t("jobTitlePlaceholder")} onChange={(event) => set({ title: event.target.value })} />
          </Field>
          <Field label={t("bio")}>
            <Textarea value={form.bio} rows={4} maxLength={BLOG_LIMITS.authorBio} onChange={(event) => set({ bio: event.target.value })} />
          </Field>
          <Field label={t("slug")} hint={t("slugHint")}>
            <Input dir="ltr" value={form.slug} maxLength={BLOG_LIMITS.slug} onChange={(event) => set({ slug: event.target.value })} />
          </Field>
          <div className="space-y-2 text-sm">
            <span className="text-muted-foreground">{t("links")}</span>
            {form.links.map((link, index) => (
              <div key={index} className="flex gap-2">
                <Input value={link.label} placeholder={t("linkLabel")} maxLength={60} onChange={(event) => set({ links: form.links.map((row, position) => (position === index ? { ...row, label: event.target.value } : row)) })} />
                <Input dir="ltr" value={link.href} placeholder="https://" onChange={(event) => set({ links: form.links.map((row, position) => (position === index ? { ...row, href: event.target.value } : row)) })} />
              </div>
            ))}
            {form.links.length < BLOG_LIMITS.authorLinks && (
              <Button size="sm" variant="outline" onClick={() => set({ links: [...form.links, { label: "", href: "" }] })}>
                <IconPlus data-icon="inline-start" />
                {t("addLink")}
              </Button>
            )}
          </div>
          {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button disabled={save.isPending || !form.name.trim()} onClick={submit}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
