import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { CLEAR_SESSION_ROUTE } from "@/lib/constants/auth.constant";
import { getCurrentUser } from "@/lib/server/get-current-user";

import { ContactCard } from "./_components/contact-card";
import { IdentityCard } from "./_components/identity-card";
import { SecurityCard } from "./_components/security-card";

export const metadata: Metadata = {
  title: "حسابي",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect(CLEAR_SESSION_ROUTE);

  const t = await getTranslations("profile");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <IdentityCard user={user} />
      <ContactCard user={user} />
      <SecurityCard />
    </div>
  );
}
