"use client";

import { useTranslations } from "next-intl";
import { IconSearch, IconUsers } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";

export function StudentsEmpty({
  filtering,
  onClear,
}: {
  filtering: boolean;
  onClear: () => void;
}) {
  const t = useTranslations("students");

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        {filtering ? (
          <>
            <IconSearch className="size-9 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">{t("noResults")}</p>
            <Button variant="outline" size="sm" onClick={onClear}>
              {t("clearFilters")}
            </Button>
          </>
        ) : (
          <>
            <IconUsers className="size-9 text-icon" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
