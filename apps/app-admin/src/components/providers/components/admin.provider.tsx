"use client";

import { createContext, useContext, useMemo } from "react";

import type { AdminScope } from "@/lib/constants/navigation.constant";
import type { AdminAccess, AuthUser } from "@/lib/types/auth";

type AdminContextValue = {
  user: AuthUser;
  access: AdminAccess;
  can: (scope: AdminScope) => boolean;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  user,
  access,
  children,
}: {
  user: AuthUser;
  access: AdminAccess;
  children: React.ReactNode;
}) {
  const value = useMemo<AdminContextValue>(() => {
    const held = new Set(access.scopes);
    return { user, access, can: (scope) => access.isSuperAdmin || held.has(scope) };
  }, [user, access]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin برّه AdminProvider");
  return value;
}
