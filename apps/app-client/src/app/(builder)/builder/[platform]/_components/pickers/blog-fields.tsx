"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconPlus, IconX } from "@easy-edu/icons";

import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";

import { useBuilderBlogCategories, useBuilderBlogPosts } from "../../_hooks/use-builder-blog";

export function BlogPostsField({ value, max = 12, disabled, onCommit }: { value: unknown; max?: number; disabled?: boolean; onCommit: (value: string[]) => void }) {
  const t = useTranslations("theme.picker");
  const ids = Array.isArray(value) ? (value as string[]) : [];
  const [search, setSearch] = useState("");
  const query = useBuilderBlogPosts(search, ids);
  const posts = query.data ?? [];
  const byId = new Map(posts.map((post) => [post.id, post]));
  const rest = posts.filter((post) => !ids.includes(post.id));

  const move = (index: number, step: number) => {
    const next = [...ids];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    onCommit(next);
  };

  return (
    <div className="space-y-2">
      {ids.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {ids.map((id, index) => (
            <li key={id} className="flex items-center gap-1.5 px-2.5 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{byId.get(id)?.title ?? t("postMissing")}</span>
              <button type="button" disabled={disabled || index === 0} aria-label={t("moveUp")} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30" onClick={() => move(index, -1)}>
                <IconArrowUp className="size-3.5" />
              </button>
              <button type="button" disabled={disabled || index === ids.length - 1} aria-label={t("moveDown")} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30" onClick={() => move(index, 1)}>
                <IconArrowDown className="size-3.5" />
              </button>
              <button type="button" disabled={disabled} aria-label={t("remove")} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => onCommit(ids.filter((item) => item !== id))}>
                <IconX className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("noPostsPicked")}</p>
      )}

      {ids.length < max && (
        <>
          <Input value={search} disabled={disabled} placeholder={t("searchPosts")} onChange={(event) => setSearch(event.target.value)} className="h-8 text-sm" />
          {query.isPending ? (
            <p className="text-xs text-muted-foreground">…</p>
          ) : rest.length ? (
            <ul className="max-h-48 space-y-1 overflow-y-auto">
              {rest.map((post) => (
                <li key={post.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onCommit([...ids, post.id])}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-sm hover:bg-muted"
                  >
                    <IconPlus className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{post.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">{t("noPosts")}</p>
          )}
        </>
      )}
    </div>
  );
}

export function BlogCategoryField({ id, value, disabled, onCommit }: { id: string; value: unknown; disabled?: boolean; onCommit: (value: string | undefined) => void }) {
  const t = useTranslations("theme.picker");
  const query = useBuilderBlogCategories();
  return (
    <NativeSelect id={id} value={typeof value === "string" ? value : ""} disabled={disabled} className="h-9 w-full" onChange={(event) => onCommit(event.target.value || undefined)}>
      <option value="">{t("chooseCategory")}</option>
      {query.data?.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </NativeSelect>
  );
}
