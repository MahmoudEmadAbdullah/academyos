"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { PlatformAction } from "@/lib/types/platforms";

import ACCEPT_TEAM_INVITATION from "@/app/(account)/platform/_graphql/accept-team-invitation";
import DECLINE_TEAM_INVITATION from "@/app/(account)/platform/_graphql/decline-team-invitation";
import INVITATION_PREVIEW from "@/app/(account)/platform/_graphql/invitation-preview";
import MY_INVITATIONS from "@/app/(account)/platform/_graphql/my-invitations";
import type { EnumKey, InvitationChannel, PlatformInvitationStatus } from "@academyos/enums";

export type InvitationView = {
  _id: string;
  platformName: string;
  platformSubdomain: string;
  platformLogo: string | null;
  roleTitle: string;
  actions: PlatformAction[];
  invitedBy: string | null;
  channel: EnumKey<typeof InvitationChannel>;
  maskedIdentifier: string;
  status: EnumKey<typeof PlatformInvitationStatus>;
  expiresAt: string;
};

export type InvitationRef = { token: string } | { id: string };

export function useInvitationPreview(token: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["invitation-preview", token],
    retry: false,
    queryFn: () =>
      fetchQuery<{ invitationPreview: { invitation: InvitationView } }>({
        query: INVITATION_PREVIEW,
        variables: { token },
        anonymous: true,
      }).then((data) => data.invitationPreview.invitation),
  });
}

export function useMyInvitations() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["my-invitations"],
    queryFn: () =>
      fetchQuery<{ myInvitations: { invitations: InvitationView[] } }>({ query: MY_INVITATIONS }).then(
        (data) => data.myInvitations.invitations,
      ),
  });
}

export function useInvitationResponse() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["my-invitations"] }),
      queryClient.invalidateQueries({ queryKey: ["invitation-preview"] }),
      queryClient.invalidateQueries({ queryKey: ["platforms"] }),
    ]);

  return {
    accept: useMutation({
      mutationFn: (input: InvitationRef) =>
        fetchQuery<{ acceptTeamInvitation: { message: string; platform: string } }>({
          query: ACCEPT_TEAM_INVITATION,
          variables: { input },
        }).then((data) => data.acceptTeamInvitation),
      onSuccess,
    }),
    decline: useMutation({
      mutationFn: (input: InvitationRef) => fetchQuery({ query: DECLINE_TEAM_INVITATION, variables: { input } }),
      onSuccess,
    }),
  };
}
