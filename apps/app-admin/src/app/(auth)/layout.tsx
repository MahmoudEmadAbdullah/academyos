import { getTranslations } from "next-intl/server";
import { IconClockShield, IconReceipt2, IconShieldLock } from "@easy-edu/icons";

import { BrandLockup } from "@academyos/frontend-shared/components/custom/logo";
import { LocaleSwitcher } from "@academyos/frontend-shared/components/layout/locale-switcher";

const POINTS = [
  { key: "review", icon: IconReceipt2 },
  { key: "roles", icon: IconShieldLock },
  { key: "session", icon: IconClockShield },
] as const;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("auth");

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="auth-aurora hidden p-10 text-white lg:order-last lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="auth-aurora-spin" />
        <div aria-hidden className="auth-aurora-veil" />
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_60%_at_50%_45%,black,transparent)]" />
        </div>

        <div className="relative flex items-center justify-end">
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[var(--blue-100)] ring-1 ring-white/15 backdrop-blur">
            {t("badge")}
          </span>
        </div>

        <div className="relative max-w-lg space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl leading-snug font-bold xl:text-4xl">{t("panelTitle")}</h2>
            <p className="text-base leading-relaxed text-white/75">{t("panelText")}</p>
          </div>
          <ul className="space-y-4">
            {POINTS.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-center gap-3 text-sm text-white/90">
                <Icon className="size-5 shrink-0 text-[var(--blue-200)]" aria-hidden="true" />
                {t(`points.${key}`)}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          © {new Date().getFullYear()} {t("brand")}
        </p>
      </aside>

      <main className="auth-main flex flex-col bg-background">
        <header className="flex items-center justify-end p-4 lg:px-10 lg:pt-8 lg:pb-0">
          <LocaleSwitcher />
        </header>

        <div className="flex flex-1 items-center justify-center px-5 pb-10 lg:px-16 xl:px-20">
          <div className="auth-form w-full max-w-md lg:max-w-[820px]">
            <BrandLockup className="mb-8" />
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
