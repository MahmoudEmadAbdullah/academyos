"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconBan, IconRosetteDiscountCheckFilled } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { type Author, BAN_DURATIONS, type BanDuration, REASON_CODES, type ReasonCode, useCommunityActions, useCommunityLog } from "../_hooks/use-community";

export function AuthorLine({ author, onBan }: { author: Author | null; onBan?: (author: Author) => void }) {
  const t = useTranslations("community");
  if (!author) return <span className="text-sm text-muted-foreground">{t("unknownAuthor")}</span>;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <UserAvatar name={author.name} className="size-8" />
      <div className="min-w-0 leading-tight">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <span className="truncate">{author.displayName || author.name}</span>
          {author.staff && <IconRosetteDiscountCheckFilled className="size-4 shrink-0 text-primary" aria-label={t("staff")} />}
          {author.banned && <Badge variant="destructive">{t("banned")}</Badge>}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          <LtrText>{author.email ?? author.phone ?? "—"}</LtrText>
          <span className="mx-1.5 opacity-40">|</span>
          {t("authorStats", { posts: author.stats.posts, answers: author.stats.answers, accepted: author.stats.accepted })}
        </p>
      </div>
      {onBan && !author.staff && !author.banned && (
        <Button variant="ghost" size="icon-sm" className="ms-auto text-muted-foreground hover:text-destructive" aria-label={t("ban.action")} title={t("ban.action")} onClick={() => onBan(author)}>
          <IconBan />
        </Button>
      )}
    </div>
  );
}

export function RejectDialog({
  open,
  pending,
  onClose,
  onConfirm,
}: {
  open: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: (reasonCode: ReasonCode, note: string) => void;
}) {
  const t = useTranslations("community.reject");
  const [reason, setReason] = useState<ReasonCode | "">("");
  const [note, setNote] = useState("");
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>{t("reason")}</FieldLabel>
          <NativeSelect value={reason} onChange={(event) => setReason(event.target.value as ReasonCode)}>
            <option value="">{t("pick")}</option>
            {REASON_CODES.map((code) => (
              <option key={code} value={code}>
                {t(`reasons.${code}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel>{t("note")}</FieldLabel>
          <Textarea value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder={t("notePlaceholder")} />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="destructive" disabled={!reason || pending} onClick={() => reason && onConfirm(reason, note.trim())}>
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BanDialog({ author, onClose }: { author: Author | null; onClose: () => void }) {
  const t = useTranslations("community.ban");
  const { ban } = useCommunityActions();
  const [duration, setDuration] = useState<BanDuration>("week");
  const [reason, setReason] = useState("");
  return (
    <Dialog open={Boolean(author)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("subtitle", { name: author?.displayName || author?.name || "" })}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>{t("duration")}</FieldLabel>
          <NativeSelect value={duration} onChange={(event) => setDuration(event.target.value as BanDuration)}>
            {BAN_DURATIONS.map((value) => (
              <option key={value} value={value}>
                {t(`durations.${value}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel>{t("reason")}</FieldLabel>
          <Textarea value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder={t("reasonPlaceholder")} />
        </Field>
        {ban.error && <p className="text-sm text-destructive">{ban.error.message}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim() || ban.isPending}
            onClick={() => author && ban.mutate({ member: author.memberId, duration, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LogSheet({ target, onClose }: { target: { target?: string; member?: string; title: string } | null; onClose: () => void }) {
  const t = useTranslations("community.log");
  const locale = useLocale();
  const format = useFormatter();
  const log = useCommunityLog(target ? { target: target.target, member: target.member } : null);
  return (
    <Sheet open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription className="line-clamp-2">{target?.title}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          {log.isPending ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : !log.data?.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ol className="relative space-y-4 border-s ps-5">
              {log.data.map((entry) => (
                <li key={entry._id} className="relative">
                  <span className="absolute -start-[1.6rem] top-1.5 size-2.5 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
                  <p className="text-sm font-medium">{t(`actions.${entry.action}`)}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.by === "admin" ? (entry.admin?.name ?? t("by.admin")) : t(`by.${entry.by}`)}
                    <span className="mx-1.5 opacity-40">|</span>
                    {format.dateTime(new Date(entry.createdAt), { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  {(entry.reasonCode || entry.note) && (
                    <p className="mt-1 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
                      {entry.reasonCode && <span className="font-medium text-foreground">{t(`reasons.${entry.reasonCode}`)} </span>}
                      {entry.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function AiScore({ score }: { score: number | null }) {
  if (score === null) return null;
  const tone = score >= 70 ? "bg-success" : score <= 25 ? "bg-destructive" : "bg-warning";
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${score}%` }} />
      </span>
      <span className="text-xs tabular-nums text-muted-foreground">{score}</span>
    </span>
  );
}

export function useDuration() {
  const format = useFormatter();
  return (value: string | null) => (value ? format.relativeTime(new Date(value)) : "—");
}
