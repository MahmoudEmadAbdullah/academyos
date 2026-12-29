"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconDots, IconExternalLink, IconPencil, IconPlus, IconPower, IconTrash, IconAddressBook } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";

import { CARD_KINDS, channelHref, type SupportChannel, useSupportChannelActions, useSupportChannels } from "../_hooks/use-support";
import { ChannelDialog } from "./channel-dialog";

const CHANNELS_MAX = 20;

export function ChannelsView() {
  const t = useTranslations("support");
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("SUPPORT_WRITE");

  const [dialog, setDialog] = useState<{ open: boolean; target: SupportChannel | null }>({ open: false, target: null });
  const channels = useSupportChannels();
  const { save, remove } = useSupportChannelActions();
  const actionError = save.error ?? remove.error;
  const rows = useMemo(() => channels.data ?? [], [channels.data]);

  const name = (row: SupportChannel) => row.label?.ar || t(`kind.${row.kind}`);
  const toggle = (row: SupportChannel) =>
    save.mutate({ id: row._id, kind: row.kind, label: row.label, value: row.value, valueEn: row.valueEn, order: row.order, active: !row.active });
  const destroy = async (row: SupportChannel) => {
    const ok = await confirm({ title: t("channel.deleteTitle"), description: t("channel.deleteHint", { name: name(row) }), confirmLabel: t("delete"), destructive: true });
    if (ok) remove.mutate(row._id);
  };

  const columns: DataColumn<SupportChannel>[] = [
    { key: "order", label: t("col.order"), render: (row) => <span className="inline-grid min-w-7 place-items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">{row.order}</span> },
    {
      key: "kind",
      label: t("col.channel"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium">{name(row)}</p>
          <p className="text-xs text-muted-foreground">{row.label ? t(`kind.${row.kind}`) : t(CARD_KINDS.includes(row.kind) ? "channel.asCard" : "channel.asIcon")}</p>
        </div>
      ),
    },
    {
      key: "value",
      label: t("col.value"),
      render: (row) => (
        <a href={channelHref(row)} target="_blank" rel="noreferrer" className="inline-flex max-w-xs items-center gap-1.5 truncate hover:text-primary">
          {row.kind === "address" ? <span className="truncate">{row.value}</span> : <LtrText className="truncate">{row.value}</LtrText>}
          <IconExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
        </a>
      ),
    },
    {
      key: "active",
      label: t("col.state"),
      render: (row) => (
        <Badge variant={row.active ? "success" : "muted"}>
          {row.active && <BadgeDot />}
          {t(row.active ? "channel.active" : "channel.inactive")}
        </Badge>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: SupportChannel) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { name: name(row) })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => setDialog({ open: true, target: row })}>
                    <IconPencil />
                    {t("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toggle(row)}>
                    <IconPower />
                    {t(row.active ? "channel.deactivate" : "channel.activate")}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => destroy(row)}>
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
        title={t("channels.title")}
        subtitle={t("channels.subtitle")}
        actions={
          canWrite && (
            <Button onClick={() => setDialog({ open: true, target: null })} disabled={rows.length >= CHANNELS_MAX}>
              <IconPlus />
              {t("channel.add")}
            </Button>
          )
        }
      />

      {actionError && (
        <p className="text-sm text-destructive" role="alert">
          {actionError.message}
        </p>
      )}

      <ListCard>
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(row) => row._id}
          isLoading={channels.isPending}
          isFetching={channels.isFetching}
          error={channels.error}
          onRetry={() => channels.refetch()}
          dimRow={(row) => !row.active}
          caption={t("channels.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconAddressBook} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("channels.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("channels.emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <ChannelDialog open={dialog.open} target={dialog.target} channels={rows} onClose={() => setDialog({ open: false, target: null })} />
    </div>
  );
}
