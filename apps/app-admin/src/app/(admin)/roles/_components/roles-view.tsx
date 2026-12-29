"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconDots, IconPencil, IconPlus, IconShieldLock, IconTrash } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { type AdminRole, SUPER_ADMIN, useAdminActions, useAdminRoles } from "@/hooks/admins/use-admins";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { RoleDialog } from "./role-dialog";

export function RolesView() {
  const t = useTranslations("roles");
  const date = useDateFormat();
  const confirm = useConfirm();
  const { access, can } = useAdmin();
  const roles = useAdminRoles();
  const { deleteRole } = useAdminActions();
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<AdminRole | "new" | null>(null);

  const canWrite = can("ADMIN_MANAGEMENT_WRITE");
  const held = new Set(access.scopes);
  const editable = (role: AdminRole) =>
    canWrite &&
    role.name !== SUPER_ADMIN &&
    role._id !== access.roleId &&
    (access.isSuperAdmin || role.scopes.every((scope) => held.has(scope)));

  const remove = async (role: AdminRole) => {
    const ok = await confirm({
      title: t("deleteTitle"),
      description: t("deleteHint", { name: role.name }),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) deleteRole.mutate(role._id);
  };

  const term = search.trim().toLowerCase();
  const rows = (roles.data ?? []).filter((role) => !term || `${role.name} ${role.description}`.toLowerCase().includes(term));

  const columns: DataColumn<AdminRole>[] = [
    {
      key: "name",
      label: t("col.name"),
      primary: true,
      render: (role) => (
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {role.name}
          {role._id === access.roleId && <Badge variant="muted">{t("yourRole")}</Badge>}
        </span>
      ),
    },
    {
      key: "description",
      label: t("col.description"),
      render: (role) => (
        <span className="text-muted-foreground">{role.name === SUPER_ADMIN ? t("superHint") : role.description || "—"}</span>
      ),
    },
    {
      key: "scopes",
      label: t("col.scopes"),
      render: (role) =>
        role.name === SUPER_ADMIN ? (
          <Badge variant="warning">{t("allScopes")}</Badge>
        ) : (
          <span className="font-semibold tabular-nums">{role.scopes.length}</span>
        ),
    },
    { key: "created", label: t("col.created"), render: (role) => <span className="text-muted-foreground">{date.long(role.createdAt, "—")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (role) =>
        editable(role) ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("actions", { name: role.name })}
              className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
            >
              <IconDots className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuItem onClick={() => setDialog(role)}>
                <IconPencil />
                {t("edit")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => remove(role)}>
                <IconTrash />
                {t("delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <ListCard
        toolbar={
          <>
            <ToolbarSearch value={search} onValueChange={setSearch} placeholder={t("searchPlaceholder")} debounceMs={0} />
            {canWrite && (
              <Button size="lg" className="h-11" onClick={() => setDialog("new")}>
                <IconPlus data-icon="inline-start" />
                {t("create")}
              </Button>
            )}
          </>
        }
      >
        {deleteRole.error && <p className="text-sm text-destructive">{deleteRole.error.message}</p>}

        <DataTable
          columns={columns}
          data={rows}
          rowKey={(role) => role._id}
          isLoading={roles.isPending}
          isFetching={roles.isFetching}
          error={roles.error}
          onRetry={() => roles.refetch()}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconShieldLock} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <RoleDialog target={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}
