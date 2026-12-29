"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconId, IconPrinter, IconRefresh, IconScan, IconSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { identityColor } from "@/lib/utils/identity-color";

import { printHtml } from "../../../exams/_hooks/paper-print";
import { useStudentGroups } from "../../_hooks/use-access";
import { type StudentCard, useReissueStudentCard, useStudentCards } from "../../_hooks/use-student-cards";
import { type CardLabels, type CardSheet, cardMarkup, cardStyles, cardsDocument } from "./card-print";

const PAGE = 24;
const PREVIEW = ".ec-preview";

export function useCardLabels(): CardLabels {
  const t = useTranslations("studentCards");
  const locale = useLocale();
  const { platform } = usePlatform();
  return {
    locale,
    platformName: platform.name,
    logoUrl: platform.logo?.fileUrl ?? null,
    primary: "var(--color-primary)",
    title: t("card.title"),
    code: t("card.code"),
    replacement: (version) => t("card.replacement", { version: version + 1 }),
    more: (count) => t("card.more", { count }),
  };
}

export function CardFace({ card, labels, className }: { card: StudentCard; labels: CardLabels; className?: string }) {
  return <div className={cn("ec-preview w-fit", className)} dangerouslySetInnerHTML={{ __html: cardMarkup(card, labels) }} />;
}

export function CardPreviewStyles() {
  return <style>{cardStyles(PREVIEW)}</style>;
}

export function printCards(cards: StudentCard[], labels: CardLabels, sheet: CardSheet) {
  return printHtml(cardsDocument(cards, { ...labels, primary: identityColor() }, sheet));
}

export function StudentCardsView() {
  const t = useTranslations("studentCards");
  const { can } = usePlatform();
  const labels = useCardLabels();
  const groups = useStudentGroups();
  const [group, setGroup] = useState<string>("");
  const [search, setSearch] = useState("");
  const [sheet, setSheet] = useState<CardSheet>("a4");
  const [limit, setLimit] = useState(PAGE);
  const [replaceFor, setReplaceFor] = useState<StudentCard | null>(null);
  const [printing, setPrinting] = useState(false);
  const cards = useStudentCards({ group: group || null });
  const reissue = useReissueStudentCard();
  const canReplace = can("PLATFORM_STUDENTS_WRITE") || can("PLATFORM_TUITION_MANAGE");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = cards.data?.cards ?? [];
    return term ? rows.filter((card) => card.name.toLowerCase().includes(term) || card.code.includes(term)) : rows;
  }, [cards.data, search]);
  const pages = sheet === "a4" ? Math.ceil(filtered.length / 10) : filtered.length;

  const print = async (rows: StudentCard[]) => {
    setPrinting(true);
    try {
      await printCards(rows, labels, sheet);
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="space-y-5">
      <CardPreviewStyles />

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/15 bg-card p-3">
        <NativeSelect
          value={group}
          onChange={(event) => {
            setGroup(event.target.value);
            setLimit(PAGE);
          }}
          className="h-9 w-auto min-w-48"
          aria-label={t("group")}
        >
          <option value="">{t("allStudents")}</option>
          {(groups.data ?? []).map((row) => (
            <option key={row._id} value={row._id}>
              {row.name}
            </option>
          ))}
        </NativeSelect>
        <div className="relative min-w-0 flex-1 basis-56">
          <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-9 ps-9" />
        </div>
        <div className="inline-flex rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("sheet.label")}>
          {(["a4", "cr80"] as CardSheet[]).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={sheet === value}
              onClick={() => setSheet(value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                sheet === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`sheet.${value}`)}
            </button>
          ))}
        </div>
        <Button onClick={() => void print(filtered)} disabled={!filtered.length || printing}>
          {printing ? <Spinner data-icon="inline-start" /> : <IconPrinter data-icon="inline-start" />}
          {t("print", { count: filtered.length })}
        </Button>
      </section>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
        {cards.data ? (
          <span>
            {t("summary", { count: filtered.length })}
            {filtered.length ? ` ${t("sep")} ${t(sheet === "a4" ? "pagesA4" : "pagesCr80", { count: pages })}` : null}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <IconScan className="size-4 text-icon" aria-hidden="true" />
          {t("scanHint")}
        </span>
      </div>

      {cards.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(85.6mm,1fr))] gap-5">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[54mm] w-[85.6mm] rounded-[3.2mm]" />
          ))}
        </div>
      ) : cards.error ? (
        <p className="text-sm text-destructive">{cards.error.message}</p>
      ) : !filtered.length ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconId className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t(search ? "noMatch" : "emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t(search ? "noMatchHint" : "emptyHint")}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(85.6mm,1fr))] justify-items-center gap-x-5 gap-y-6">
            {filtered.slice(0, limit).map((card) => (
              <figure key={card._id} className="group space-y-2">
                <CardFace card={card} labels={labels} className="transition-transform duration-200 group-hover:-translate-y-0.5" />
                <figcaption className="flex items-center justify-between gap-2 px-1">
                  <span className="min-w-0 truncate text-xs text-muted-foreground">
                    {card.version > 0 ? t("card.replacement", { version: card.version + 1 }) : t("original")}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="sm" onClick={() => void print([card])} disabled={printing}>
                      <IconPrinter data-icon="inline-start" />
                      {t("printOne")}
                    </Button>
                    {canReplace ? (
                      <Button variant="ghost" size="sm" onClick={() => setReplaceFor(card)}>
                        <IconRefresh data-icon="inline-start" />
                        {t("replace")}
                      </Button>
                    ) : null}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          {filtered.length > limit ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setLimit((value) => value + PAGE)}>
                {t("showMore", { count: filtered.length - limit })}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ReplaceCardDialog
        card={replaceFor}
        pending={reissue.isPending}
        error={reissue.error?.message ?? null}
        onClose={() => {
          setReplaceFor(null);
          reissue.reset();
        }}
        onConfirm={(card, andPrint) =>
          reissue.mutate(card._id, {
            onSuccess: (fresh) => {
              setReplaceFor(null);
              if (andPrint) void print([fresh]);
            },
          })
        }
      />
    </div>
  );
}

export function ReplaceCardDialog({
  card,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  card: { _id: string; name: string } | null;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (card: { _id: string; name: string }, andPrint: boolean) => void;
}) {
  const t = useTranslations("studentCards.replaceDialog");
  return (
    <Dialog open={Boolean(card)} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title", { name: card?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => card && onConfirm(card, false)}>
            {t("confirm")}
          </Button>
          <Button disabled={pending} onClick={() => card && onConfirm(card, true)}>
            {pending ? <Spinner data-icon="inline-start" /> : <IconPrinter data-icon="inline-start" />}
            {t("confirmPrint")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
