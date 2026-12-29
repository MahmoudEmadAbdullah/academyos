"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import { STATUS_BADGE, type ThemeVersion, versionLabel } from "../_hooks/use-themes";

export function VersionSheet({ version, onClose }: { version: ThemeVersion | null; onClose: () => void }) {
  const t = useTranslations("themes.version");
  const status = useTranslations("themes.status");
  const common = useTranslations("common");
  const format = useFormatter();
  const side = useLocale().startsWith("ar") ? "left" : "right";

  const zone = (value: string) => (["header", "main", "footer"].includes(value) ? t(`zone.${value}`) : value);

  return (
    <Sheet open={Boolean(version)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className="gap-0 data-[side=left]:w-full data-[side=left]:sm:max-w-xl data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {version && (
          <>
            <SheetHeader className="border-b p-5">
              <SheetTitle className="flex items-center gap-2 text-lg font-semibold">
                {t("title")} <LtrText numeric>{versionLabel(version)}</LtrText>
                <Badge variant={STATUS_BADGE[version.status] ?? "muted"}>{status(version.status)}</Badge>
              </SheetTitle>
              <SheetDescription>
                <LtrText>
                  {version.layoutKey}@{version.layoutVersion}
                </LtrText>
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t("pages", { count: version.pages.length })}</h3>
                <ul className="divide-y rounded-2xl border text-sm">
                  {version.pages.map((page) => (
                    <li key={page.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate font-medium">
                          {page.title}
                          {page.kind === "group" && <Badge variant="muted">{t("group")}</Badge>}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          <LtrText>{page.slug}</LtrText>
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">{t("sections", { count: page.sections.length })}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t("widgets", { count: version.widgetCatalog.length })}</h3>
                <ul className="divide-y rounded-2xl border text-sm">
                  {version.widgetCatalog.map((widget) => (
                    <li key={widget.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{widget.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          <LtrText>{widget.key}</LtrText>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 text-xs text-muted-foreground">
                        {(widget.zones ?? []).map((value) => (
                          <Badge key={value} variant="muted">
                            {zone(value)}
                          </Badge>
                        ))}
                        {widget.maxInstances !== null && <span>{t("max", { count: format.number(widget.maxInstances) })}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <SheetFooter className="border-t p-5">
              <Button variant="outline" onClick={onClose}>
                {common("close")}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
