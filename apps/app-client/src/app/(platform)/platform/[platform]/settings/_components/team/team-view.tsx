"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import {
  type TablerIcon,
  IconCrown,
  IconDeviceMobile,
  IconMail,
  IconMailForward,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconShieldLock,
  IconTrash,
  IconUserPlus,
  IconUsers,
  IconUserX,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import {
  type InviteResult,
  type TeamInvitation,
  type TeamMember,
  type TeamRole,
  useTeamActions,
  useTeamInvitations,
  useTeamMembers,
  useTeamRoles,
} from "../../_hooks/use-team";
import { InviteDialog } from "./invite-dialog";
import { InviteLink } from "./invite-link";
import { RoleDialog } from "./role-dialog";

type Tab = "members" | "invitations" | "roles";

export function TeamView() {
  const t = useTranslations("team");
  const { can } = usePlatform();
  const editable = can("PLATFORM_MEMBERS_WRITE");
  const [tab, setTab] = useState<Tab>("members");
  const [inviting, setInviting] = useState(false);

  const readable = can("PLATFORM_MEMBERS_READ");
  const members = useTeamMembers(readable);
  const invitations = useTeamInvitations(readable);
  const roles = useTeamRoles(readable);

  if (!readable) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
        <IconShieldLock className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{t("noAccessTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("noAccessHint")}</p>
        </div>
      </div>
    );
  }

  if (members.isError || roles.isError || invitations.isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void members.refetch();
            void roles.refetch();
            void invitations.refetch();
          }}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  const loading = members.isPending || roles.isPending || invitations.isPending;
  const custom = (roles.data?.roles ?? []).filter((role) => !role.system);

  const tiles: { key: Tab; icon: TablerIcon; value: string }[] = [
    { key: "members", icon: IconUsers, value: String(members.data?.length ?? 0) },
    { key: "invitations", icon: IconMailForward, value: String(invitations.data?.length ?? 0) },
    { key: "roles", icon: IconShieldLock, value: t("rolesOf", { count: custom.length, max: roles.data?.maxRoles ?? 15 }) },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {editable && (
          <Button onClick={() => setInviting(true)} disabled={loading}>
            <IconUserPlus data-icon="inline-start" />
            {t("invite")}
          </Button>
        )}
      </header>

      <div className="grid grid-cols-3 gap-3" role="tablist" aria-label={t("title")}>
        {tiles.map(({ key, icon: Icon, value }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "min-w-0 rounded-2xl border bg-card p-3 text-start shadow-xs transition-all sm:p-4 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
              tab === key && "border-primary ring-1 ring-primary",
            )}
          >
            <span className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
              <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
              <span className="w-full min-w-0 truncate text-xs text-muted-foreground sm:w-auto sm:text-sm">{t(`tab.${key}`)}</span>
            </span>
            <span className="mt-2 block truncate text-xl font-semibold sm:mt-3 sm:text-2xl tabular-nums leading-[1.5] tracking-tight">
              {loading ? "…" : value}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : tab === "members" ? (
        <MembersPanel members={members.data ?? []} roles={roles.data?.roles ?? []} />
      ) : tab === "invitations" ? (
        <InvitationsPanel invitations={invitations.data ?? []} editable={editable} onInvite={() => setInviting(true)} />
      ) : (
        <RolesPanel roles={roles.data?.roles ?? []} maxRoles={roles.data?.maxRoles ?? 15} editable={editable} />
      )}

      <InviteDialog open={inviting} roles={roles.data?.roles ?? []} onClose={() => setInviting(false)} />
    </div>
  );
}

function MembersPanel({ members, roles }: { members: TeamMember[]; roles: TeamRole[] }) {
  const t = useTranslations("team");
  const format = useFormatter();
  const confirm = useConfirm();
  const { changeRole, removeMember } = useTeamActions();
  const assignable = roles.filter((role) => role.assignable);
  const error = changeRole.error ?? removeMember.error;

  const remove = async (member: TeamMember) => {
    const ok = await confirm({
      title: t("removeTitle", { name: member.name }),
      description: t("removeHint"),
      confirmLabel: t("remove"),
      destructive: true,
    });
    if (ok) removeMember.mutate(member._id);
  };

  return (
    <section className="space-y-3">
      {error && <p className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm text-destructive">{error.message}</p>}

      <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
        {members.map((member) => (
          <li key={member._id} className="grid grid-cols-1 gap-x-4 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="flex min-w-0 items-center gap-3">
              {member.owner ? (
                <span className="grid size-10 shrink-0 place-items-center">
                  <IconCrown className="size-7" aria-hidden="true" />
                </span>
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-primary">
                  {member.name.trim().charAt(0)}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-2">
                  <span className="truncate font-medium">{member.name}</span>
                  {member.self && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{t("you")}</span>}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  <LtrText>{[member.email, member.phone].filter(Boolean).join(" · ")}</LtrText>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {member.joinedAt && (
                <span className="text-xs text-muted-foreground">
                  {t("joined", { date: format.dateTime(new Date(member.joinedAt), { day: "numeric", month: "short", year: "numeric" }) })}
                </span>
              )}

              {member.manageable ? (
                <>
                  <NativeSelect
                    aria-label={t("role")}
                    value={member.roleId}
                    disabled={changeRole.isPending}
                    className="h-8 w-44"
                    onChange={(event) => changeRole.mutate({ member: member._id, role: event.target.value })}
                  >
                    {!assignable.some((role) => role._id === member.roleId) && <option value={member.roleId}>{member.roleTitle}</option>}
                    {assignable.map((role) => (
                      <option key={role._id} value={role._id}>
                        {role.title}
                      </option>
                    ))}
                  </NativeSelect>
                  <Button size="icon-sm" variant="destructive" aria-label={t("remove")} disabled={removeMember.isPending} onClick={() => remove(member)}>
                    <IconUserX />
                  </Button>
                </>
              ) : (
                <Badge variant={member.owner ? "warning" : "muted"}>{member.roleTitle}</Badge>
              )}
            </div>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">{t("membersNote")}</p>
    </section>
  );
}

function InvitationsPanel({ invitations, editable, onInvite }: { invitations: TeamInvitation[]; editable: boolean; onInvite: () => void }) {
  const t = useTranslations("team");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const { resend, revoke } = useTeamActions();
  const [fresh, setFresh] = useState<{ id: string; result: InviteResult } | null>(null);
  const error = resend.error ?? revoke.error;

  if (invitations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
        <IconMailForward className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{t("noInvitationsTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("noInvitationsHint")}</p>
        </div>
        {editable && (
          <Button onClick={onInvite}>
            <IconUserPlus data-icon="inline-start" />
            {t("invite")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <section className="space-y-3">
      {error && <p className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm text-destructive">{error.message}</p>}

      <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
        {invitations.map((invitation) => {
          const expired = invitation.status === "EXPIRED";
          const Icon = invitation.channel === "EMAIL" ? IconMail : IconDeviceMobile;
          return (
            <li key={invitation._id} className="space-y-3 p-4">
              <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center">
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      <LtrText>{invitation.identifier}</LtrText>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {t("invitationMeta", { role: invitation.roleTitle, by: invitation.invitedBy ?? "—" })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Badge variant={expired ? "muted" : "warning"}>
                    {expired ? t("expired") : t("expiresIn", { when: format.relativeTime(new Date(invitation.expiresAt), now) })}
                  </Badge>
                  {editable && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={resend.isPending}
                        onClick={() => resend.mutate(invitation._id, { onSuccess: (result) => setFresh({ id: invitation._id, result }) })}
                      >
                        <IconRefresh data-icon="inline-start" />
                        {t("resend")}
                      </Button>
                      <Button size="icon-sm" variant="destructive" aria-label={t("revoke")} disabled={revoke.isPending} onClick={() => revoke.mutate(invitation._id)}>
                        <IconX />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {fresh?.id === invitation._id && <InviteLink result={fresh.result} />}
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-muted-foreground">{t("invitationsNote")}</p>
    </section>
  );
}

function RolesPanel({ roles, maxRoles, editable }: { roles: TeamRole[]; maxRoles: number; editable: boolean }) {
  const t = useTranslations("team");
  const confirm = useConfirm();
  const { saveRole, deleteRole } = useTeamActions();
  const [editing, setEditing] = useState<TeamRole | "new" | null>(null);
  const custom = roles.filter((role) => !role.system);
  const full = custom.length >= maxRoles;

  const destroy = async (role: TeamRole) => {
    const ok = await confirm({
      title: t("deleteRoleTitle", { title: role.title }),
      description: t("deleteRoleHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) deleteRole.mutate(role._id);
  };

  return (
    <section className="space-y-3">
      {deleteRole.error && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm text-destructive">{deleteRole.error.message}</p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <article key={role._id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                {role.system ? <IconCrown className="size-6 shrink-0" aria-hidden="true" /> : <IconShieldLock className="size-6 shrink-0" aria-hidden="true" />}
                <p className="truncate font-semibold">{role.title}</p>
              </div>
              <Badge variant="muted">{t("membersCount", { count: role.members })}</Badge>
            </div>

            <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
              {role.system ? t("ownerRoleHint") : role.description || t("permissionsCount", { count: role.actions.length })}
            </p>

            {!role.system && (
              <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
                <span className="text-xs text-muted-foreground">{t("permissionsCount", { count: role.actions.length })}</span>
                {editable && role.editable ? (
                  <div className="flex gap-1.5">
                    <Button size="icon-sm" variant="outline" aria-label={t("edit")} onClick={() => setEditing(role)}>
                      <IconPencil />
                    </Button>
                    <Button size="icon-sm" variant="destructive" aria-label={t("delete")} disabled={deleteRole.isPending} onClick={() => destroy(role)}>
                      <IconTrash />
                    </Button>
                  </div>
                ) : (
                  editable && <span className="text-xs text-muted-foreground">{t("roleLocked")}</span>
                )}
              </div>
            )}
          </article>
        ))}

        {editable && (
          <button
            type="button"
            disabled={full}
            onClick={() => setEditing("new")}
            className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary disabled:pointer-events-none disabled:opacity-60"
          >
            <IconPlus className="size-6" aria-hidden="true" />
            {full ? t("rolesFull", { max: maxRoles }) : t("newRole")}
          </button>
        )}
      </div>

      <RoleDialog
        open={editing !== null}
        initial={editing === "new" ? null : editing}
        pending={saveRole.isPending}
        error={saveRole.error?.message}
        onClose={() => {
          saveRole.reset();
          setEditing(null);
        }}
        onSubmit={(input) => saveRole.mutate(input, { onSuccess: () => setEditing(null) })}
      />
    </section>
  );
}
