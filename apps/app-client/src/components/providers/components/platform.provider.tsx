"use client";

import { createContext, useContext, useMemo } from "react";

import type {
  Platform,
  PlatformAccess,
  PlatformAction,
} from "@/lib/types/platforms";

type PlatformContextValue = {
  platform: Platform;
  access: PlatformAccess | null;
  subdomain: string;
  can: (action: PlatformAction) => boolean;
  scoped: boolean;
};

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({
  platform,
  access,
  children,
}: {
  platform: Platform;
  access: PlatformAccess | null;
  children: React.ReactNode;
}) {
  const value = useMemo<PlatformContextValue>(
    () => ({
      platform,
      access,
      subdomain: platform.subdomain,
      can: (action) =>
        Boolean(access?.isOwner || access?.actions?.includes(action)),
      scoped: Boolean(access?.scopedCourses),
    }),
    [platform, access],
  );

  return (
    <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
  );
}

export function useOptionalPlatform() {
  return useContext(PlatformContext);
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error("usePlatform لازم يتنادى جوّه مسار منصّة");
  }
  return context;
}
