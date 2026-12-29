"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconEye, IconMessages } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";

import { useAtlasFormat } from "../_hooks/use-atlas-format";
import { CONVERSATIONS_PAGE_SIZE, CONVERSATION_STATES, type AtlasConversation, type ConversationState, useAtlasConversations } from "../_hooks/use-atlas";

export function ConversationsView() {
  const t = useTranslations("atlas");
  const f = useAtlasFormat();

  const [page, setPage] = useState(1);
  const [state, setState] = useState<ConversationState | null>(null);
  const [search, setSearch] = useState("");
  const conversations = useAtlasConversations(page, state, search);

  const columns: DataColumn<AtlasConversation>[] = [
    {
      key: "title",
      label: t("conversations.col.title"),
      primary: true,
      render: (row) => (
        <Link href={`/atlas/conversations/${row._id}`} className="block max-w-80 truncate rounded font-medium outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50" dir="auto">
          {row.title || t("conversations.untitled")}
        </Link>
      ),
    },
    {
      key: "platform",
      label: t("conversations.col.platform"),
      render: (row) =>
        row.platform ? (
          <div className="min-w-0">
            <p className="truncate">{row.platform.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText>{row.platform.subdomain}</LtrText>
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground">{t("deletedPlatform")}</span>
        ),
    },
    { key: "user", label: t("conversations.col.user"), render: (row) => <span className="whitespace-nowrap">{row.user.fullname || t("conversations.unnamed")}</span> },
    { key: "messages", label: t("conversations.col.messages"), num: true, render: (row) => f.number(row.messageCount) },
    { key: "tokens", label: t("conversations.col.tokens"), num: true, render: (row) => f.number(row.totalTokens) },
    { key: "cost", label: t("conversations.col.cost"), num: true, render: (row) => f.cost(row.costUsd) },
    { key: "lastMessageAt", label: t("conversations.col.lastMessageAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{f.moment(row.lastMessageAt)}</span> },
    {
      key: "state",
      label: t("conversations.col.state"),
      render: (row) => (
        <Badge variant={row.deleted ? "muted" : "success"}>
          {!row.deleted && <BadgeDot />}
          {t(`conversations.state.${row.deleted ? "deleted" : "active"}`)}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Link
          href={`/atlas/conversations/${row._id}`}
          aria-label={t("conversations.open", { title: row.title || t("conversations.untitled") })}
          title={t("conversations.view")}
          className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconEye className="size-5" aria-hidden="true" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("conversations.title")} subtitle={t("conversations.subtitle")} />

      <ListCard
        toolbar={
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("conversations.filterLabel")}>
              {([null, ...CONVERSATION_STATES] as const).map((option) => (
                <button
                  key={option ?? "all"}
                  type="button"
                  aria-pressed={state === option}
                  onClick={() => {
                    setState(option);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    state === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`conversations.state.${option ?? "all"}`)}
                </button>
              ))}
            </div>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("conversations.searchPlaceholder")}
            />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={conversations.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={conversations.isPending}
          isFetching={conversations.isFetching}
          error={conversations.error}
          onRetry={() => conversations.refetch()}
          dimRow={(row) => row.deleted}
          caption={t("conversations.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconMessages} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("conversations.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{state || search ? t("conversations.emptyFiltered") : t("conversations.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={conversations.data?.pagination ?? { page, limit: CONVERSATIONS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
