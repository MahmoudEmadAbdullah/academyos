"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { AdminScope } from "@/lib/constants/navigation.constant";

import ADMIN_CANDIDATE from "./_graphql/admin-candidate";
import ADMIN_ROLES from "./_graphql/admin-roles";
import ADMIN_SCOPES from "./_graphql/admin-scopes";
import ADMIN_USERS from "./_graphql/admin-users";
import ASSIGN_ADMIN_ROLE from "./_graphql/assign-admin-role";
import CREATE_ADMIN_ROLE from "./_graphql/create-admin-role";
import DELETE_ADMIN_ROLE from "./_graphql/delete-admin-role";
import REVOKE_ADMIN_ROLE from "./_graphql/revoke-admin-role";
import UPDATE_ADMIN_ROLE from "./_graphql/update-admin-role";
import UPDATE_ADMIN_ROLE_SCOPES from "./_graphql/update-admin-role-scopes";

export { SUPER_ADMIN_ROLE as SUPER_ADMIN } from "@academyos/constants";

export type AdminRole = { _id: string; name: string; description: string; scopes: AdminScope[]; createdAt: string | null };

export type AdminUser = {
  _id: string;
  fullname: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  lastSeen: string | null;
  blocked: boolean;
  adminRole: Pick<AdminRole, "_id" | "name" | "scopes"> | null;
};

export type ScopeGroup = {
  title: string;
  description: string | null;
  domains: { title: string; description: string | null; scopes: { scope: AdminScope; description: string }[] }[];
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const ADMINS_PAGE_SIZE = 20;

export function useAdminUsers(page: number, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["admins", "users", page, search],
    queryFn: () =>
      fetchQuery<{ adminUsers: { data: AdminUser[]; pagination: Pagination } }>({
        query: ADMIN_USERS,
        variables: { input: { page, limit: ADMINS_PAGE_SIZE, search: search || undefined } },
      }).then((data) => data.adminUsers),
    placeholderData: (previous) => previous,
  });
}

export function useAdminRoles() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["admins", "roles"],
    queryFn: () =>
      fetchQuery<{ adminRoles: { data: AdminRole[] } }>({ query: ADMIN_ROLES, variables: { input: { limit: 100 } } }).then(
        (data) => data.adminRoles.data,
      ),
  });
}

export function useAdminScopes(enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["admins", "scopes"],
    enabled,
    staleTime: 10 * 60_000,
    queryFn: () => fetchQuery<{ adminScopes: { data: ScopeGroup[] } }>({ query: ADMIN_SCOPES }).then((data) => data.adminScopes.data),
  });
}

export function useAdminActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["admins"] });

  return {
    findCandidate: useMutation({
      mutationFn: (identifier: string) =>
        fetchQuery<{ adminCandidate: { user: AdminUser | null } }>({ query: ADMIN_CANDIDATE, variables: { identifier } }).then(
          (data) => data.adminCandidate.user,
        ),
    }),
    assign: useMutation({
      mutationFn: (input: { user: string; role: string }) => fetchQuery({ query: ASSIGN_ADMIN_ROLE, variables: { input } }),
      onSuccess,
    }),
    revoke: useMutation({
      mutationFn: (user: string) => fetchQuery({ query: REVOKE_ADMIN_ROLE, variables: { user } }),
      onSuccess,
    }),
    createRole: useMutation({
      mutationFn: (input: { name: string; description: string; scopes: AdminScope[] }) =>
        fetchQuery({ query: CREATE_ADMIN_ROLE, variables: { input } }),
      onSuccess,
    }),
    updateRole: useMutation({
      mutationFn: async (input: { id: string; name: string; description: string; scopes: AdminScope[] }) => {
        await fetchQuery({ query: UPDATE_ADMIN_ROLE, variables: { id: input.id, input: { name: input.name, description: input.description } } });
        await fetchQuery({ query: UPDATE_ADMIN_ROLE_SCOPES, variables: { id: input.id, input: { scopes: input.scopes } } });
      },
      onSuccess,
    }),
    deleteRole: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: DELETE_ADMIN_ROLE, variables: { id } }),
      onSuccess,
    }),
  };
}
