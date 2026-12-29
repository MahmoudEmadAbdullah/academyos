"use client";

import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { type LegalText, useAffiliateTerms } from "../_hooks/use-affiliate";

const pick = (text: LegalText, locale: string) => (locale === "en" ? text.en || text.ar : text.ar || text.en);

function LegalBody({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((block) => block.split("\n").filter((line) => line.trim()));
  return (
    <div className="space-y-2 text-sm leading-7 text-muted-foreground">
      {blocks.map((lines, index) =>
        lines.every((line) => line.startsWith("- ")) ? (
          <ul key={index} className="list-disc space-y-1 ps-5">
            {lines.map((line, i) => (
              <li key={i}>{line.slice(2)}</li>
            ))}
          </ul>
        ) : (
          <div key={index} className="space-y-1">
            {lines.map((line, i) =>
              line.startsWith("- ") ? (
                <p key={i} className="ps-3">
                  • {line.slice(2)}
                </p>
              ) : (
                <p key={i}>{line}</p>
              ),
            )}
          </div>
        ),
      )}
    </div>
  );
}

export function TermsDialog({
  open,
  onClose,
  accept,
}: {
  open: boolean;
  onClose: () => void;
  accept?: { pending: boolean; error: string | null; onAccept: () => void };
}) {
  const t = useTranslations("affiliate");
  const locale = useLocale();
  const date = useDateFormat();
  const terms = useAffiliateTerms(open);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92svh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">{terms.data ? pick(terms.data.title, locale) : t("termsTitle")}</DialogTitle>
          {terms.data && (
            <DialogDescription>
              {pick(terms.data.lead, locale)} {t("termsUpdatedAt", { date: date.long(terms.data.updatedAt, "") })}
            </DialogDescription>
          )}
        </DialogHeader>

        {terms.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : terms.error ? (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{terms.error.message}</AlertDescription>
          </Alert>
        ) : (
          <ol className="space-y-5">
            {terms.data.sections.map((section, index) => (
              <li key={index} className="space-y-2">
                <h3 className="font-semibold">
                  {index + 1}. {pick(section.title, locale)}
                </h3>
                <LegalBody text={pick(section.body, locale)} />
              </li>
            ))}
          </ol>
        )}

        {accept?.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{accept.error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          {accept && (
            <Button disabled={accept.pending || !terms.data} onClick={accept.onAccept}>
              {accept.pending && <Spinner />}
              {t("acceptTerms")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
