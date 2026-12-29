"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconDots, IconFolders, IconPencil, IconPlus, IconPower, IconTrash } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { FAQ_PAGES, type FaqCategory, type FaqPage, paginate, useFaq, useFaqActions } from "../_hooks/use-faq";
import { CategoryDialog } from "./category-dialog";
import { PageBadges } from "./page-badges";

export function CategoriesView() {
  const t = useTranslations("faq");
  const date = useDateFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("BILLING_WRITE");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sitePage, setSitePage] = useState<FaqPage | "">("");
  const [dialog, setDialog] = useState<{ open: boolean; target: FaqCategory | null }>({ open: false, target: null });

  const faq = useFaq();
  const { saveCategory, removeCategory } = useFaqActions();
  const actionError = saveCategory.error ?? removeCategory.error;
  const categories = useMemo(() => faq.data?.categories ?? [], [faq.data]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of faq.data?.items ?? []) map.set(item.category, (map.get(item.category) ?? 0) + 1);
    return map;
  }, [faq.data]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return categories.filter(
      (category) => (!sitePage || category.pages.includes(sitePage)) && (!term || category.title.ar.toLowerCase().includes(term) || category.title.en.toLowerCase().includes(term)),
    );
  }, [categories, search, sitePage]);
  const paged = paginate(rows, page);

  const remove = async (row: FaqCategory) => {
    const ok = await confirm({ title: t("category.deleteTitle"), description: t("category.deleteHint", { name: row.title.ar }), confirmLabel: t("delete"), destructive: true });
    if (ok) removeCategory.mutate(row.key);
  };

  const columns: DataColumn<FaqCategory>[] = [
    { key: "order", label: t("col.order"), render: (row) => <span className="inline-grid min-w-7 place-items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">{row.order}</span> },
    {
      key: "title",
      label: t("col.category"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium">{row.title.ar}</p>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {row.title.en}
          </p>
        </div>
      ),
    },
    { key: "questions", label: t("col.questions"), num: true, render: (row) => counts.get(row.key) ?? 0 },
    { key: "pages", label: t("col.page"), render: (row) => <PageBadges pages={row.pages} /> },
    {
      key: "active",
      label: t("col.state"),
      render: (row) => (
        <Badge variant={row.active ? "success" : "muted"}>
          {row.active && <BadgeDot />}
          {t(row.active ? "state.active" : "state.inactive")}
        </Badge>
      ),
    },
    { key: "createdAt", label: t("col.createdAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.createdAt)}</span> },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: FaqCategory) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { name: row.title.ar })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => setDialog({ open: true, target: row })}>
                    <IconPencil />
                    {t("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => saveCategory.mutate({ key: row.key, title: row.title, pages: row.pages, order: row.order, active: !row.active })}>
                    <IconPower />
                    {t(row.active ? "deactivate" : "activate")}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => remove(row)}>
                    <IconTrash />
                    {t("delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("category.title")}
        subtitle={t("category.subtitle")}
        actions={
          canWrite && (
            <Button onClick={() => setDialog({ open: true, target: null })}>
              <IconPlus />
              {t("category.add")}
            </Button>
          )
        }
      />

      {actionError && (
        <p className="text-sm text-destructive" role="alert">
          {actionError.message}
        </p>
      )}

      <ListCard
        toolbar={
          <>
            <NativeSelect
              aria-label={t("filter.page")}
              value={sitePage}
              className="w-44"
              onChange={(event) => {
                setSitePage(event.target.value as FaqPage | "");
                setPage(1);
              }}
            >
              <option value="">{t("filter.allPages")}</option>
              {FAQ_PAGES.map((option) => (
                <option key={option} value={option}>
                  {t(`page.${option}`)}
                </option>
              ))}
            </NativeSelect>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("category.searchPlaceholder")}
            />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={paged.data}
          rowKey={(row) => row.key}
          isLoading={faq.isPending}
          isFetching={faq.isFetching}
          error={faq.error}
          onRetry={() => faq.refetch()}
          dimRow={(row) => !row.active}
          caption={t("category.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconFolders} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("category.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{search || sitePage ? t("emptyFiltered") : t("category.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={paged.pagination}
          onPageChange={setPage}
        />
      </ListCard>

      <CategoryDialog open={dialog.open} target={dialog.target} categories={categories} onClose={() => setDialog({ open: false, target: null })} />
    </div>
  );
}
