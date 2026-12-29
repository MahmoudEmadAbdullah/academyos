"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import type { Platform } from "@/lib/types/platforms";
import { platformHref } from "@/lib/utils/platform-path";

import { CreatePlatformForm } from "./create-platform-form";

export function CreatePlatformFlow() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleCreated = (platform: Platform) => {
    queryClient.invalidateQueries({ queryKey: ["platforms"] });
    router.replace(platformHref(platform.subdomain));
  };

  return (
    <CreatePlatformForm
      onCreated={handleCreated}
      onCancel={() => router.push(HOME_ROUTE)}
    />
  );
}
