import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LoginForm } from "./_components/login-form";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
};

export default async function LoginPage() {
  const t = await getTranslations("auth");

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{t("loginTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("loginSubtitle")}</p>
      </header>

      <LoginForm />

      <p className="text-xs leading-relaxed text-muted-foreground">{t("internal")}</p>
    </div>
  );
}
