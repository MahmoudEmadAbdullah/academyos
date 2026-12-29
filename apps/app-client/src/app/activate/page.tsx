import type { Metadata } from "next";

import { BrandLockup } from "@academyos/frontend-shared/components/custom/logo";
import { getCurrentUser } from "@/lib/server/get-current-user";

import { ActivateScreen } from "./activate-screen";

export const metadata: Metadata = { title: "تفعيل حساب المدرّس", robots: { index: false } };

export default async function ActivatePage({ searchParams }: { searchParams: Promise<{ code?: string; phone?: string }> }) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center bg-background px-4 py-10">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-primary/12 to-transparent"
      />
      <BrandLockup className="mb-8 text-lg" />
      <ActivateScreen
        initialCode={params.code ?? ""}
        initialPhone={params.phone ?? ""}
        signedIn={Boolean(user)}
        userName={user?.fullname ?? null}
      />
    </div>
  );
}
