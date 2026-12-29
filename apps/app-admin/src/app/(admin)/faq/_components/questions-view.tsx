"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconDots, IconFolder, IconHelpCircle, IconPencil, IconPlus, IconPower, IconTrash } from "@easy-edu/icons";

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

import { FAQ_PAGES, type FaqItem, type FaqPage, paginate, useFaq, useFaqActions } from "../_hooks/use-faq";
import { PageBadges } from "./page-badges";

export function QuestionsView() {
  const t = useTranslations("faq");
  const date = useDateFormat();
  const router = useRouter();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("BILLING_WRITE");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sitePage, setSitePage] = useState<FaqPage | "">("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState<"" | "active" | "inactive">("");

  const faq = useFaq();
  const { saveItem, removeItem } = useFaqActions();
  const actionError = saveItem.error ?? removeItem.error;
  const categories = useMemo(() => faq.data?.categories ?? [], [faq.data]);
  const items = useMemo(() => faq.data?.items ?? [], [faq.data]);
  const byKey = useMemo(() => new Map(categories.map((entry) => [entry.key, entry])), [categories]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const position = (key: string) => categories.findIndex((entry) => entry.key === key);
    return items
      .filter((item) => {
        const parent = byKey.get(item.category);
        if (category && item.category !== category) return false;
        if (sitePage && !parent?.pages.includes(sitePage)) return false;
        if (state && (state === "active") !== item.active) return false;
        return !term || [item.question.ar, item.question.en, item.answer.ar, item.answer.en].some((text) => text.toLowerCase().includes(term));
      })
      .sort((a, b) => position(a.category) - position(b.category) || a.order - b.order);
  }, [items, categories, byKey, search, sitePage, category, state]);
  const paged = paginate(rows, page);
  const reset = () => setPage(1);

  const remove = async (row: FaqItem) => {
    const ok = await confirm({ title: t("question.deleteTitle"), description: t("question.deleteHint", { name: row.question.ar }), confirmLabel: t("delete"), destructive: true });
    if (ok) removeItem.mutate(row.key);
  };

  const columns: DataColumn<FaqItem>[] = [
    { key: "order", label: t("col.order"), render: (row) => <span className="inline-grid min-w-7 place-items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">{row.order}</span> },
    {
      key: "question",
      label: t("col.question"),
      primary: true,
      render: (row) => (
        <div className="max-w-xl min-w-0">
          <Link href={`/faq/questions/${encodeURIComponent(row.key)}`} className="block rounded font-medium outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50">
            {row.question.ar}
          </Link>
          <p className="line-clamp-1 text-xs text-muted-foreground">{row.answer.ar}</p>
        </div>
      ),
    },
    {
      key: "category",
      label: t("col.category"),
      render: (row) => {
        const parent = byKey.get(row.category);
        return parent ? (
          <Badge variant="muted">
            <IconFolder aria-hidden="true" />
            {parent.title.ar}
          </Badge>
        ) : (
          <span className="text-xs text-destructive">{t("question.orphan")}</span>
        );
      },
    },
    { key: "pages", label: t("col.page"), render: (row) => <PageBadges pages={byKey.get(row.category)?.pages ?? []} /> },
    {
      key: "active",
      label: t("col.state"),
      render: (row) => {
        const hidden = row.active && byKey.get(row.category)?.active === false;
        return (
          <Badge variant={hidden ? "warning" : row.active ? "success" : "muted"}>
            {row.active && !hidden && <BadgeDot />}
            {t(hidden ? "state.categoryOff" : row.active ? "state.active" : "state.inactive")}
          </Badge>
        );
      },
    },
    { key: "createdAt", label: t("col.createdAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.createdAt)}</span> },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: FaqItem) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { name: row.question.ar })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => router.push(`/faq/questions/${encodeURIComponent(row.key)}`)}>
                    <IconPencil />
                    {t("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => saveItem.mutate({ key: row.key, category: row.category, question: row.question, answer: row.answer, order: row.order, active: !row.active })}
                  >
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
        title={t("question.title")}
        subtitle={t("question.subtitle")}
        actions={
          canWrite && (
            <Button nativeButton={false} render={<Link href="/faq/questions/new" />}>
              <IconPlus />
              {t("question.add")}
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
            <div className="flex flex-wrap gap-2">
              <NativeSelect
                aria-label={t("filter.page")}
                value={sitePage}
                className="w-40"
                onChange={(event) => {
                  setSitePage(event.target.value as FaqPage | "");
                  reset();
                }}
              >
                <option value="">{t("filter.allPages")}</option>
                {FAQ_PAGES.map((option) => (
                  <option key={option} value={option}>
                    {t(`page.${option}`)}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label={t("filter.category")}
                value={category}
                className="w-48"
                onChange={(event) => {
                  setCategory(event.target.value);
                  reset();
                }}
              >
                <option value="">{t("filter.allCategories")}</option>
                {categories.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.title.ar}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label={t("filter.state")}
                value={state}
                className="w-32"
                onChange={(event) => {
                  setState(event.target.value as typeof state);
                  reset();
                }}
              >
                <option value="">{t("filter.allStates")}</option>
                <option value="active">{t("state.active")}</option>
                <option value="inactive">{t("state.inactive")}</option>
              </NativeSelect>
            </div>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                reset();
              }}
              placeholder={t("question.searchPlaceholder")}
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
          caption={t("question.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconHelpCircle} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("question.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{search || sitePage || category || state ? t("emptyFiltered") : t("question.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={paged.pagination}
          onPageChange={setPage}
        />
      </ListCard>

    </div>
  );
}
