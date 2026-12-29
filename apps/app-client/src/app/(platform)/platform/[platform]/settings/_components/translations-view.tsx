"use client";

import Link from "next/link";
import {
  IconAlertCircle as AlertCircle,
  IconChecks as Checks,
  IconChevronLeft as ChevronLeft,
  IconEyeOff as EyeOff,
  IconLanguage as Languages,
  IconMessageCircleExclamation as Review,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { platformHref } from "@/lib/utils/platform-path";

import {
  TRANSLATION_KINDS,
  completion,
  useTranslationOverview,
  type TranslationCounts,
  type TranslationOverviewItem,
} from "../_hooks/use-translations";
import { SettingsHero } from "./settings-hero";
import { useTranslationTarget } from "./translation-target";

export function TranslationsView() {
  const t = useTranslations("translations");
  const { subdomain } = usePlatform();
  const { languages, target } = useTranslationTarget();
  const overview = useTranslationOverview(target?.locale ?? null);

  if (languages.isPending) return <Spinner className="mx-auto my-16 size-6 text-muted-foreground" />;

  if (!target) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 py-8">
          <Languages className="size-6 text-muted-foreground" />
          <h1 className="text-lg font-semibold">{t("noLanguageTitle")}</h1>
          <p className="max-w-xl text-sm text-muted-foreground">{t("noLanguageText")}</p>
          <Button nativeButton={false} render={<Link href={platformHref(subdomain, "/settings/languages")} />}>{t("goLanguages")}</Button>
        </CardContent>
      </Card>
    );
  }

  const language = target.language.nativeName;
  const data = overview.data;
  const review = data ? data.totals.draft + data.totals.outdated : 0;

  return (
    <>
      <SettingsHero
        title={t("title")}
        description={t("subtitle", { language })}
        stats={
          data
            ? [
                { key: "done", icon: Checks, tone: "success", label: t("statDone"), value: `${completion(data.totals)}%` },
                { key: "review", icon: Review, label: t("statReview"), value: review },
              ]
            : undefined
        }
      />

      {!target.published && (
        <Alert>
          <EyeOff />
          <AlertDescription>
            {t("unpublished", { language })}{" "}
            <Link className="font-medium underline" href={platformHref(subdomain, "/settings/languages")}>
              {t("goLanguages")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {overview.isPending ? (
        <Spinner className="mx-auto my-12 size-6 text-muted-foreground" />
      ) : overview.error || !data ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{t("loadError")}</AlertDescription>
        </Alert>
      ) : !data.items.length ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        TRANSLATION_KINDS.map((kind) => {
          const rows = data.items.filter((item) => item.kind === kind);
          if (!rows.length) return null;
          return (
            <section key={kind} className="space-y-2">
              <h2 className="text-sm font-semibold text-muted-foreground">{t(`kind.${kind}`)}</h2>
              <Card className="divide-y py-0">
                {rows.map((item) => (
                  <Row key={`${item.kind}:${item.id}`} item={item} href={itemHref(subdomain, item)} />
                ))}
              </Card>
            </section>
          );
        })
      )}
    </>
  );
}

export const itemHref = (subdomain: string, item: Pick<TranslationOverviewItem, "kind" | "id">) =>
  platformHref(subdomain, `/settings/translations/${item.kind.toLowerCase()}/${encodeURIComponent(item.id)}`);

function Row({ item, href }: { item: TranslationOverviewItem; href: string }) {
  const t = useTranslations("translations");
  const percent = completion(item);

  return (
    <Link href={href} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium" dir="auto">
            {item.kind === "BLOG" && item.id === "categories" ? t("blogCategories") : item.title}
          </span>
          <StateBadges counts={item} />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-1.5 w-full max-w-64 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className={percent === 100 ? "h-full bg-success" : "h-full bg-primary"}
              style={{ inlineSize: `${percent}%` }}
            />
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{t("counts", { done: item.done, total: item.total })}</span>
        </div>
      </div>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground ltr:rotate-180" />
    </Link>
  );
}

export function StateBadges({ counts }: { counts: TranslationCounts }) {
  const t = useTranslations("translations");
  return (
    <>
      {counts.missing > 0 && <Badge variant="muted">{t("missing", { count: counts.missing })}</Badge>}
      {counts.outdated > 0 && <Badge variant="warning">{t("outdated", { count: counts.outdated })}</Badge>}
      {counts.draft > 0 && <Badge variant="default">{t("draft", { count: counts.draft })}</Badge>}
    </>
  );
}
