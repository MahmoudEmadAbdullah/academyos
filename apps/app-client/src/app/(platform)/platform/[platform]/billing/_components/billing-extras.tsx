import { useTranslations } from "next-intl";
import { IconCash, IconCertificate, IconChevronDown, IconWallet, IconWorld } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";

const INCLUDED = [
  { key: "site", icon: IconWorld },
  { key: "students", icon: IconCertificate },
  { key: "payments", icon: IconCash },
  { key: "wallet", icon: IconWallet },
] as const;

const QUESTIONS = ["change", "cancel", "expiry"] as const;

export function AllPlansInclude() {
  const t = useTranslations("billing.includes");

  return (
    <section className="space-y-4">
      <h2 className="text-center text-lg font-semibold">{t("title")}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {INCLUDED.map(({ key, icon: Icon }) => (
          <div key={key} className="rounded-2xl border bg-card p-5">
            <IconBadge icon={Icon} size="md" />
            <h3 className="mt-3 font-semibold">{t(`${key}.title`)}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`${key}.body`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BillingFaq() {
  const t = useTranslations("billing");

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("faq.title")}</h2>
      <div className="divide-y overflow-hidden rounded-3xl border bg-card">
        {QUESTIONS.map((key) => (
          <details key={key} className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{t(`faq.${key}.q`)}</span>
              <IconChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{t(`faq.${key}.a`)}</p>
          </details>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{t("priceNote")}</p>
    </section>
  );
}
