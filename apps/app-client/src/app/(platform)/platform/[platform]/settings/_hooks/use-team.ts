"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PlatformAction } from "@/lib/types/platforms";

import CHANGE_TEAM_MEMBER_ROLE from "../_graphql/team/change-team-member-role";
import DELETE_TEAM_ROLE from "../_graphql/team/delete-team-role";
import INVITE_TEAM_MEMBER from "../_graphql/team/invite-team-member";
import PLATFORM_ACTIONS from "../_graphql/team/platform-actions";
import REMOVE_TEAM_MEMBER from "../_graphql/team/remove-team-member";
import RESEND_TEAM_INVITATION from "../_graphql/team/resend-team-invitation";
import REVOKE_TEAM_INVITATION from "../_graphql/team/revoke-team-invitation";
import SAVE_TEAM_ROLE from "../_graphql/team/save-team-role";
import TEAM_INVITATIONS from "../_graphql/team/team-invitations";
import TEAM_MEMBERS from "../_graphql/team/team-members";
import TEAM_ROLES from "../_graphql/team/team-roles";
import type {
  EnumKey,
  InvitationChannel as InvitationChannelEnum,
  InvitationKind,
  PlatformInvitationStatus,
} from "@academyos/enums";

export type TeamRole = {
  _id: string;
  title: string;
  description: string;
  actions: PlatformAction[];
  system: boolean;
  members: number;
  editable: boolean;
  assignable: boolean;
};

export type TeamMember = {
  _id: string;
  name: string;
  email: string | null;
  phone: string | null;
  roleId: string;
  roleTitle: string;
  owner: boolean;
  self: boolean;
  manageable: boolean;
  joinedAt: string | null;
};

export type InvitationStatus = EnumKey<typeof PlatformInvitationStatus>;
export type InvitationChannel = EnumKey<typeof InvitationChannelEnum>;

export type TeamInvitation = {
  _id: string;
  channel: InvitationChannel;
  identifier: string;
  roleId: string;
  roleTitle: string;
  invitedBy: string | null;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  kind: EnumKey<typeof InvitationKind>;
  instructor: string | null;
};

export type ActionGroup = {
  title: string;
  domains: { title: string; actions: { action: PlatformAction; description: string }[] }[];
};

export type InviteResult = { message: string; link: string; emailed: boolean; invitation: { identifier: string; channel: InvitationChannel } };

export type SaveRoleInput = { role?: string; title: string; description: string; actions: PlatformAction[] };

const KEYS = ["team-roles", "team-members", "team-invitations"] as const;

export function useTeamRoles(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["team-roles", subdomain],
    enabled,
    queryFn: () =>
      fetchQuery<{ teamRoles: { roles: TeamRole[]; maxRoles: number } }>({ query: TEAM_ROLES }).then((data) => data.teamRoles),
  });
}

export function useTeamMembers(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["team-members", subdomain],
    enabled,
    queryFn: () =>
      fetchQuery<{ teamMembers: { members: TeamMember[] } }>({ query: TEAM_MEMBERS }).then((data) => data.teamMembers.members),
  });
}

export function useTeamInvitations(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["team-invitations", subdomain],
    enabled,
    queryFn: () =>
      fetchQuery<{ teamInvitations: { invitations: TeamInvitation[] } }>({ query: TEAM_INVITATIONS }).then(
        (data) => data.teamInvitations.invitations,
      ),
  });
}

export function usePlatformActions(enabled: boolean) {
  const fetchQuery = useFetch();
  const locale = useLocale();
  return useQuery({
    queryKey: ["platform-actions", locale],
    enabled,
    staleTime: Infinity,
    queryFn: () =>
      fetchQuery<{ platformActions: { data: ActionGroup[] } }>({ query: PLATFORM_ACTIONS }).then((data) => data.platformActions.data),
  });
}

export function useTeamActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => Promise.all(KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key, subdomain] })));

  return {
    saveRole: useMutation({
      mutationFn: (input: SaveRoleInput) => fetchQuery({ query: SAVE_TEAM_ROLE, variables: { input } }),
      onSuccess,
    }),
    deleteRole: useMutation({
      mutationFn: (role: string) => fetchQuery({ query: DELETE_TEAM_ROLE, variables: { role } }),
      onSuccess,
    }),
    changeRole: useMutation({
      mutationFn: (input: { member: string; role: string }) => fetchQuery({ query: CHANGE_TEAM_MEMBER_ROLE, variables: input }),
      onSuccess,
    }),
    removeMember: useMutation({
      mutationFn: (member: string) => fetchQuery({ query: REMOVE_TEAM_MEMBER, variables: { member } }),
      onSuccess,
    }),
    invite: useMutation({
      mutationFn: (input: { identifier: string; role: string }) =>
        fetchQuery<{ inviteTeamMember: InviteResult }>({ query: INVITE_TEAM_MEMBER, variables: { input } }).then(
          (data) => data.inviteTeamMember,
        ),
      onSuccess,
    }),
    resend: useMutation({
      mutationFn: (invitation: string) =>
        fetchQuery<{ resendTeamInvitation: InviteResult }>({ query: RESEND_TEAM_INVITATION, variables: { invitation } }).then(
          (data) => data.resendTeamInvitation,
        ),
      onSuccess,
    }),
    revoke: useMutation({
      mutationFn: (invitation: string) => fetchQuery({ query: REVOKE_TEAM_INVITATION, variables: { invitation } }),
      onSuccess,
    }),
  };
}
