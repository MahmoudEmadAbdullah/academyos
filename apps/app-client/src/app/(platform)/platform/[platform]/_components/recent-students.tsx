import Link from "next/link";
import { IconArrowLeft, IconArrowRight, IconUsers } from "@easy-edu/icons";
import { getLocale, getTranslations } from "next-intl/server";

import { IconBadge } from "@/components/custom/icon-badge";
import type { StudentsSummary } from "@/lib/apis/overview.api";
import { platformHref } from "@/lib/utils/platform-path";

export async function RecentStudents({ subdomain, summary }: { subdomain: string; summary: StudentsSummary }) {
  const [t, locale] = await Promise.all([getTranslations("overview"), getLocale()]);
  const Forward = locale === "ar" ? IconArrowLeft : IconArrowRight;
  const href = platformHref(subdomain, "/students");

  const numbers = [
    { key: "total", label: t("studentsTotal"), value: summary.total },
    { key: "active", label: t("studentsActive"), value: summary.active, tone: "text-success" },
    { key: "recent", label: t("studentsRecent"), value: summary.recent, tone: "text-primary" },
    {
      key: "suspended",
      label: t("studentsSuspended"),
      value: summary.suspended,
      tone: summary.suspended > 0 ? "text-destructive" : undefined,
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <IconBadge icon={IconUsers} className="rounded-xl" />
          <h2 className="text-base font-semibold">{t("studentsTitle")}</h2>
        </div>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-primary hover:bg-primary/5"
        >
          {t("viewAll")}
          <Forward className="size-4" />
        </Link>
      </header>

      <dl className="grid grid-cols-2 divide-x divide-y sm:grid-cols-4 sm:divide-y-0 rtl:divide-x-reverse">
        {numbers.map((item) => (
          <div key={item.key} className="px-5 py-3.5">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd data-num className={`mt-0.5 text-2xl font-semibold ${item.tone ?? ""}`}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
