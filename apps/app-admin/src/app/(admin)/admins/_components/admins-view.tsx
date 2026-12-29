"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconShield, IconShieldOff, IconUserPlus, IconUsersGroup } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { ADMINS_PAGE_SIZE, type AdminUser, SUPER_ADMIN, useAdminActions, useAdminUsers } from "@/hooks/admins/use-admins";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { AssignRoleDialog } from "./assign-role-dialog";

export function AdminsView() {
  const t = useTranslations("admins");
  const date = useDateFormat();
  const confirm = useConfirm();
  const { user: me, access, can } = useAdmin();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<AdminUser | "new" | null>(null);

  const admins = useAdminUsers(page, search);
  const { revoke } = useAdminActions();
  const canWrite = can("ADMIN_MANAGEMENT_WRITE");

  const manageable = (row: AdminUser) =>
    canWrite && row._id !== me._id && (access.isSuperAdmin || row.adminRole?.name !== SUPER_ADMIN);

  const remove = async (row: AdminUser) => {
    const ok = await confirm({
      title: t("revokeTitle"),
      description: t("revokeHint", { name: row.fullname }),
      confirmLabel: t("revoke"),
      destructive: true,
    });
    if (ok) revoke.mutate(row._id);
  };

  const columns: DataColumn<AdminUser>[] = [
    {
      key: "user",
      label: t("col.admin"),
      primary: true,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={row.fullname} src={row.avatarUrl} shape="rounded" className="size-8" />
          <div className="min-w-0">
            <p className="flex items-center gap-2 truncate font-medium">
              {row.fullname}
              {row._id === me._id && <Badge variant="muted">{t("you")}</Badge>}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText numeric={!row.email}>{row.email ?? row.phone ?? ""}</LtrText>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: t("col.role"),
      render: (row) =>
        row.adminRole ? (
          <Badge variant={row.adminRole.name === SUPER_ADMIN ? "warning" : "default"}>{row.adminRole.name}</Badge>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <Badge variant={row.blocked ? "destructive" : "success"}>
          <BadgeDot />
          {row.blocked ? t("blocked") : t("active")}
        </Badge>
      ),
    },
    {
      key: "lastSeen",
      label: t("col.lastSeen"),
      render: (row) => <span className="text-muted-foreground">{date.long(row.lastSeen, t("never"))}</span>,
    },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) =>
        manageable(row) ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setDialog(row)}>
              <IconShield data-icon="inline-start" />
              {t("changeRole")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={revoke.isPending}
              onClick={() => remove(row)}
            >
              <IconShieldOff data-icon="inline-start" />
              {t("revoke")}
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <ListCard
        toolbar={
          <>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
            />
            {canWrite && (
              <Button size="lg" className="h-11" onClick={() => setDialog("new")}>
                <IconUserPlus data-icon="inline-start" />
                {t("add")}
              </Button>
            )}
          </>
        }
      >
        {revoke.error && <p className="text-sm text-destructive">{revoke.error.message}</p>}

        <DataTable
          columns={columns}
          data={admins.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={admins.isPending}
          isFetching={admins.isFetching}
          error={admins.error}
          onRetry={() => admins.refetch()}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconUsersGroup} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={admins.data?.pagination ?? { page, limit: ADMINS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>

      <AssignRoleDialog target={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}
