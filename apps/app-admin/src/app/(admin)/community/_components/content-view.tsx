"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconCheck, IconEyeOff, IconFlag, IconHistory, IconLock, IconLockOpen, IconMessages, IconPin, IconPinnedOff, IconRestore, IconRosetteDiscountCheck, IconX } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import {
  type Author,
  type ContentItem,
  type ContentStatus,
  FEATURE_STATUSES,
  STATUS_BADGE,
  STATUSES,
  TARGET_TYPES,
  type TargetType,
  useCommunityActions,
  useCommunityContent,
  useCommunityTaxonomy,
} from "../_hooks/use-community";
import { AiScore, AuthorLine, BanDialog, LogSheet, RejectDialog } from "./shared";

export function ContentView() {
  const t = useTranslations("community.content");
  const tq = useTranslations("community.queue");
  const locale = useLocale();
  const format = useFormatter();
  const taxonomy = useCommunityTaxonomy();

  const [type, setType] = useState<TargetType>("post");
  const [status, setStatus] = useState<ContentStatus | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ContentItem | null>(null);
  const content = useCommunityContent({ type, status, category, search, page });
  const counts = content.data?.counts;

  const reset = () => setPage(1);
  const columns: DataColumn<ContentItem>[] = [
    {
      key: "content",
      label: t("col.content"),
      primary: true,
      render: (row) => (
        <button type="button" onClick={() => setOpen(row)} className="min-w-0 max-w-xl text-start outline-none focus-visible:underline">
          <p className="flex items-center gap-1.5 font-medium">
            {row.pinned && <IconPin className="size-4 shrink-0 text-primary" aria-label={t("pinned")} />}
            {row.locked && <IconLock className="size-4 shrink-0 text-icon" aria-label={t("locked")} />}
            {row.official && <IconRosetteDiscountCheck className="size-4 shrink-0 text-primary" aria-label={t("official")} />}
            <span className="line-clamp-1" dir="auto">
              {row.title ?? row.post?.title ?? "—"}
            </span>
          </p>
          <p className="line-clamp-1 text-xs text-muted-foreground" dir="auto">
            {row.excerpt}
          </p>
        </button>
      ),
    },
    { key: "author", label: t("col.author"), render: (row) => <span className="whitespace-nowrap text-sm">{row.author?.displayName || row.author?.name || "—"}</span> },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge variant={STATUS_BADGE[row.status]}>{t(`status.${row.status}`)}</Badge>
          {row.openReports > 0 && (
            <Badge variant="destructive">
              <IconFlag />
              {format.number(row.openReports)}
            </Badge>
          )}
        </span>
      ),
    },
    { key: "score", label: t("col.score"), num: true, align: "end", sortValue: (row) => row.score, render: (row) => format.number(row.score) },
    { key: "createdAt", label: t("col.createdAt"), sortValue: (row) => row.createdAt, render: (row) => <span className="whitespace-nowrap text-muted-foreground">{format.dateTime(new Date(row.createdAt), { dateStyle: "medium" })}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <ListCard
        toolbar={
          <>
            <NativeSelect
              aria-label={t("filter.type")}
              value={type}
              className="w-36"
              onChange={(event) => {
                setType(event.target.value as TargetType);
                setCategory(null);
                reset();
              }}
            >
              {TARGET_TYPES.map((value) => (
                <option key={value} value={value}>
                  {tq(`types.${value}`)}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label={t("filter.status")}
              value={status ?? ""}
              className="w-44"
              onChange={(event) => {
                setStatus((event.target.value || null) as ContentStatus | null);
                reset();
              }}
            >
              <option value="">{t("filter.allStatuses", { count: counts?.all ?? 0 })}</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`status.${value}`)} ({format.number(counts?.[value] ?? 0)})
                </option>
              ))}
            </NativeSelect>
            {type === "post" && (
              <NativeSelect
                aria-label={t("filter.category")}
                value={category ?? ""}
                className="w-44"
                onChange={(event) => {
                  setCategory(event.target.value || null);
                  reset();
                }}
              >
                <option value="">{t("filter.allCategories")}</option>
                {taxonomy.data?.categories.map((row) => (
                  <option key={row.key} value={row.key}>
                    {locale === "ar" ? row.name.ar : row.name.en}
                  </option>
                ))}
              </NativeSelect>
            )}
            {type === "post" && (
              <ToolbarSearch
                value={search}
                onValueChange={(value) => {
                  setSearch(value);
                  reset();
                }}
                placeholder={t("search")}
              />
            )}
          </>
        }
      >
        <DataTable
          columns={columns}
          data={content.data?.items ?? []}
          rowKey={(row) => row._id}
          isLoading={content.isPending}
          isFetching={content.isFetching}
          error={content.error}
          onRetry={() => content.refetch()}
          dimRow={(row) => row.status === "removed" || row.status === "hidden"}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconMessages} size="lg" />
              <p className="font-medium">{t("emptyTitle")}</p>
            </div>
          }
          pagination={content.data?.pagination}
          onPageChange={setPage}
          pageSizeOptions={[20]}
        />
      </ListCard>
      <ContentSheet item={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function ContentSheet({ item, onClose }: { item: ContentItem | null; onClose: () => void }) {
  const t = useTranslations("community.content");
  const tq = useTranslations("community.queue");
  const locale = useLocale();
  const { can } = useAdmin();
  const canWrite = can("COMMUNITY_WRITE");
  const taxonomy = useCommunityTaxonomy();
  const { moderate, updatePost, official } = useCommunityActions();
  const [rejecting, setRejecting] = useState(false);
  const [banning, setBanning] = useState<Author | null>(null);
  const [log, setLog] = useState(false);

  const done = { onSuccess: onClose };
  const busy = moderate.isPending || updatePost.isPending || official.isPending;
  const error = moderate.error ?? updatePost.error ?? official.error;

  return (
    <>
      <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full gap-0 sm:max-w-xl">
          {item && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle className="leading-snug" dir="auto">
                  {item.title ?? item.post?.title}
                </SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-2">
                  <Badge variant={STATUS_BADGE[item.status]}>{t(`status.${item.status}`)}</Badge>
                  <Badge variant="outline" bordered>
                    {tq(`types.${item.type}`)}
                  </Badge>
                  {item.moderation.verdict && (
                    <span className="inline-flex items-center gap-2 text-xs">
                      {tq(`verdict.${item.moderation.verdict}`)} <AiScore score={item.moderation.score} />
                    </span>
                  )}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <p className="whitespace-pre-line break-words text-sm leading-relaxed" dir="auto">
                  {item.excerpt}
                </p>
                <AuthorLine author={item.author} onBan={canWrite ? setBanning : undefined} />

                {canWrite && item.type === "post" && item.status !== "removed" && (
                  <div className="space-y-3 rounded-xl border p-4">
                    <p className="text-sm font-semibold">{t("postSettings")}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => updatePost.mutate({ id: item._id, pinned: !item.pinned }, done)}>
                        {item.pinned ? <IconPinnedOff /> : <IconPin />}
                        {item.pinned ? t("unpin") : t("pin")}
                      </Button>
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => updatePost.mutate({ id: item._id, locked: !item.locked }, done)}>
                        {item.locked ? <IconLockOpen /> : <IconLock />}
                        {item.locked ? t("unlock") : t("lock")}
                      </Button>
                    </div>
                    <Field>
                      <FieldLabel>{t("move")}</FieldLabel>
                      <NativeSelect defaultValue="" disabled={busy} onChange={(event) => event.target.value && updatePost.mutate({ id: item._id, category: event.target.value }, done)}>
                        <option value="">{t("movePick")}</option>
                        {taxonomy.data?.categories.map((row) => (
                          <option key={row.key} value={row.key}>
                            {locale === "ar" ? row.name.ar : row.name.en}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                    {item.featureStatus && (
                      <Field>
                        <FieldLabel>{t("featureStatus")}</FieldLabel>
                        <NativeSelect value={item.featureStatus} disabled={busy} onChange={(event) => updatePost.mutate({ id: item._id, featureStatus: event.target.value }, done)}>
                          {FEATURE_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {t(`feature.${value}`)}
                            </option>
                          ))}
                        </NativeSelect>
                      </Field>
                    )}
                  </div>
                )}

                {canWrite && item.type === "answer" && item.status === "published" && (
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => official.mutate({ id: item._id, official: !item.official }, done)}>
                    <IconRosetteDiscountCheck />
                    {item.official ? t("unofficial") : t("markOfficial")}
                  </Button>
                )}
                {error && <p className="text-sm text-destructive">{error.message}</p>}
              </div>

              <SheetFooter className="flex-row flex-wrap gap-2 border-t">
                <Button variant="ghost" size="sm" onClick={() => setLog(true)}>
                  <IconHistory />
                  {tq("history")}
                </Button>
                <span className="flex-1" />
                {canWrite && item.status !== "removed" && (
                  <>
                    {(item.status === "hidden" || item.status === "rejected") && (
                      <Button size="sm" disabled={busy} onClick={() => moderate.mutate({ type: item.type, id: item._id, action: "restore" }, done)}>
                        <IconRestore />
                        {t("restore")}
                      </Button>
                    )}
                    {(item.status === "pending" || item.status === "review") && (
                      <Button size="sm" disabled={busy} onClick={() => moderate.mutate({ type: item.type, id: item._id, action: "approve" }, done)}>
                        <IconCheck />
                        {tq("approve")}
                      </Button>
                    )}
                    {item.status !== "hidden" && item.status !== "rejected" && (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => moderate.mutate({ type: item.type, id: item._id, action: "hide" }, done)}>
                        <IconEyeOff />
                        {tq("hide")}
                      </Button>
                    )}
                    {item.status !== "rejected" && (
                      <Button size="sm" variant="destructive" disabled={busy} onClick={() => setRejecting(true)}>
                        <IconX />
                        {tq("reject")}
                      </Button>
                    )}
                  </>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
      {item && (
        <RejectDialog
          open={rejecting}
          pending={moderate.isPending}
          onClose={() => setRejecting(false)}
          onConfirm={(reasonCode, note) =>
            moderate.mutate(
              { type: item.type, id: item._id, action: "reject", reasonCode, note: note || undefined },
              {
                onSuccess: () => {
                  setRejecting(false);
                  onClose();
                },
              },
            )
          }
        />
      )}
      <BanDialog author={banning} onClose={() => setBanning(null)} />
      <LogSheet target={log && item ? { target: item._id, title: item.title ?? item.post?.title ?? "" } : null} onClose={() => setLog(false)} />
    </>
  );
}
