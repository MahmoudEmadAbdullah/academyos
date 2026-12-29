"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconEye, IconNews, IconPin, IconPlus, IconRestore, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";
import { useBlogScope, blogPath } from "../_hooks/blog-scope";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { SearchBar, type SearchTab } from "@/components/custom/search-bar";

import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import {
  BLOG_POST_FILTERS,
  type BlogPostFilter,
  type BlogPostRow,
  BLOG_LOCALES,
  useBlogPosts,
  useBlogTaxonomy,
  useDeleteBlogPosts,
  usePostMutation,
} from "../_hooks/use-blog";
import { StateBadge } from "./state-badge";

const PAGE_SIZE = 20;

export function PostsView() {
  const t = useTranslations("blog");
  const { subdomain, can } = useBlogScope();
  const canWrite = can("PLATFORM_BLOG_WRITE");
  const canPublish = can("PLATFORM_BLOG_PUBLISH");

  const [filter, setFilter] = useState<BlogPostFilter>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [locale, setLocale] = useState<string>("ar");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const posts = useBlogPosts({ filter, search, category, page, limit: PAGE_SIZE, locale });
  const taxonomy = useBlogTaxonomy(locale);
  const remove = useDeleteBlogPosts();
  const restore = usePostMutation<{ id: string }>("restore", "restoreAdminBlogPost");

  const counts = posts.data?.counts;
  const tabs = useMemo<SearchTab<BlogPostFilter>[]>(
    () => BLOG_POST_FILTERS.map((value) => ({ value, label: t(`filter.${value}`), count: counts?.[value] })),
    [t, counts],
  );

  const reset = () => {
    setPage(1);
    setSelected([]);
  };
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const rows = posts.data?.posts ?? [];
  const trash = filter === "trash";
  const allChecked = rows.length > 0 && rows.every((row) => selected.includes(row.id));

  const removeSelected = () => {
    if (!selected.length || !window.confirm(t("confirmDelete", { count: selected.length }))) return;
    remove.mutate(selected, { onSuccess: () => setSelected([]) });
  };

  return (
    <div className="space-y-5">
      <SearchBar
        value={search}
        onValueChange={(value) => {
          setSearch(value);
          reset();
        }}
        placeholder={t("searchPlaceholder")}
        tabs={tabs}
        tab={filter}
        onTabChange={(value) => {
          setFilter(value);
          reset();
        }}
        pending={posts.isFetching}
        actions={
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <NativeSelect
              aria-label={t("language")}
              value={locale}
              className="h-9 w-full sm:w-32"
              onChange={(event) => {
                setLocale(event.target.value);
                setCategory("");
                reset();
              }}
            >
              {BLOG_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {t(`locale.${code}`)}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label={t("category")}
              value={category}
              className="h-9 w-full sm:w-52"
              onChange={(event) => {
                setCategory(event.target.value);
                reset();
              }}
            >
              <option value="">{t("allCategories")}</option>
              <option value="none">{t("noCategory")}</option>
              {taxonomy.data?.categories.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </NativeSelect>
            {canWrite && (
              <Button nativeButton={false} render={<Link href={blogPath(`/blog/new?locale=${locale}`)} />}>
                <IconPlus data-icon="inline-start" />
                {t("newPost")}
              </Button>
            )}
          </div>
        }
      />

      {selected.length > 0 && canPublish && !trash && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-4 py-2.5 text-sm">
          <span>{t("selected", { count: selected.length })}</span>
          <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={removeSelected}>
            <IconTrash data-icon="inline-start" />
            {t("delete")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            {t("clearSelection")}
          </Button>
        </div>
      )}
      {(remove.error || restore.error) && <p className="text-sm text-destructive">{(remove.error ?? restore.error)?.message}</p>}

      {posts.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : posts.error || !posts.data ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border py-12 text-center">
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
          <Button variant="outline" size="sm" onClick={() => posts.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconNews className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{search || category ? t("emptyFiltered") : t(`empty.${filter}`)}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
          {canWrite && filter === "all" && !search && !category && (
            <Button nativeButton={false} render={<Link href={blogPath(`/blog/new?locale=${locale}`)} />}>
              <IconPlus data-icon="inline-start" />
              {t("writeFirst")}
            </Button>
          )}
        </div>
      ) : (
        <>
          <ul className={cn("divide-y overflow-hidden rounded-2xl border bg-card", posts.isPlaceholderData && "opacity-60")}>
            {canPublish && !trash && (
              <li className="flex items-center gap-3 bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
                <Checkbox
                  aria-label={t("selectAll")}
                  checked={allChecked}
                  onCheckedChange={(checked) => setSelected(checked ? rows.map((row) => row.id) : [])}
                />
                {t("selectAll")}
              </li>
            )}
            {rows.map((row) => (
              <PostRow
                key={row.id}
                row={row}
                href={blogPath(`/blog/${row.id}`)}
                selectable={canPublish && !trash}
                checked={selected.includes(row.id)}
                onToggle={() => toggle(row.id)}
                onRestore={canPublish && trash ? () => restore.mutate({ id: row.id }) : undefined}
                restoring={restore.isPending && restore.variables?.id === row.id}
              />
            ))}
          </ul>
          <DataPager
            pagination={{
              page: posts.data.page,
              limit: PAGE_SIZE,
              totalPages: posts.data.pages,
              totalItems: posts.data.total,
              hasPrev: posts.data.page > 1,
              hasNext: posts.data.page < posts.data.pages,
            }}
            onPageChange={(next) => {
              setPage(next);
              setSelected([]);
            }}
            pageSizeOptions={[PAGE_SIZE]}
          />
        </>
      )}
    </div>
  );
}

function PostRow({
  row,
  href,
  selectable,
  checked,
  onToggle,
  onRestore,
  restoring,
}: {
  row: BlogPostRow;
  href: string;
  selectable: boolean;
  checked: boolean;
  onToggle: () => void;
  onRestore?: () => void;
  restoring: boolean;
}) {
  const t = useTranslations("blog");
  const date = useDateFormat();
  const when = row.deletedAt ?? (row.state === "draft" ? row.updatedAt : row.publishedAt);

  return (
    <li className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30">
      {selectable && <Checkbox aria-label={row.title} checked={checked} onCheckedChange={onToggle} />}
      <span className="hidden aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:block">
        {row.coverUrl ? <img src={row.coverUrl} alt="" className="size-full object-cover" /> : null}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        {row.deletedAt ? (
          <p className="truncate font-medium">{row.title}</p>
        ) : (
          <Link href={href} className="block truncate font-medium hover:text-primary">
            {row.title}
          </Link>
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {row.category && <span>{row.category.name}</span>}
          {row.author && <span>{row.author.name}</span>}
          <span>
            {t(row.deletedAt ? "when.deleted" : `when.${row.state}`, { date: date.long(when) })}
          </span>
          {row.state === "published" && !row.deletedAt && (
            <span className="inline-flex items-center gap-1">
              <IconEye className="size-3.5" aria-hidden="true" />
              {row.views}
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {row.featured && <IconPin className="size-4 text-primary" aria-label={t("featured")} />}
        {row.hasDraft && <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs text-warning">{t("hasDraft")}</span>}
        {!row.deletedAt && <StateBadge state={row.state} />}
        {onRestore && (
          <Button size="sm" variant="outline" disabled={restoring} onClick={onRestore}>
            <IconRestore data-icon="inline-start" />
            {t("restore")}
          </Button>
        )}
      </div>
    </li>
  );
}
