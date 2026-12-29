"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconBan, IconCheck, IconSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { type AtlasBanCandidate, type AtlasBanKind, useAtlasActions, useAtlasBanCandidates } from "../_hooks/use-atlas";

export type BanPreset = { kind: AtlasBanKind; target: string; name: string };

export function BanDialog({ open, preset, onClose }: { open: boolean; preset?: BanPreset | null; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body preset={preset ?? null} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ preset, onClose }: { preset: BanPreset | null; onClose: () => void }) {
  const t = useTranslations("atlas.bans");
  const common = useTranslations("common");
  const { ban } = useAtlasActions();

  const [kind, setKind] = useState<AtlasBanKind>(preset?.kind ?? "USER");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<AtlasBanCandidate | null>(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const candidates = useAtlasBanCandidates(kind, term, !preset);
  const rows = candidates.data ?? [];
  const value = preset?.target ?? picked?._id ?? "";
  const valid = value.length > 0 && reason.trim().length >= 3;

  const submit = () => {
    if (!valid) return;
    ban.mutate({ kind, target: value, reason: reason.trim() }, { onSuccess: onClose });
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("dialog.title")}</DialogTitle>
        <DialogDescription>{t(`dialog.hint.${kind}`)}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {preset ? (
          <div className="rounded-xl border bg-muted/40 px-4 py-3 text-sm">
            <p className="text-xs text-muted-foreground">{t(`kind.${preset.kind}`)}</p>
            <p className="font-medium">{preset.name}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="group" aria-label={t("dialog.kind")}>
              {(["USER", "PLATFORM"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={kind === option}
                  onClick={() => {
                    setKind(option);
                    setPicked(null);
                    setSearch("");
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    kind === option ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`kind.${option}`)}
                </button>
              ))}
            </div>

            <Field>
              <FieldLabel htmlFor="ban-search">{t(`dialog.pick.${kind}`)}</FieldLabel>
              <div className="relative">
                <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input id="ban-search" autoFocus value={search} maxLength={80} placeholder={t(`dialog.search.${kind}`)} className="ps-9" onChange={(event) => setSearch(event.target.value)} />
              </div>

              <ul className={cn("max-h-56 overflow-y-auto rounded-xl border", candidates.isFetching && "opacity-70 transition-opacity")} aria-label={t(`dialog.pick.${kind}`)}>
                {candidates.isPending ? (
                  <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-muted-foreground">
                    <Spinner />
                    {common("loading")}
                  </li>
                ) : candidates.isError ? (
                  <li className="px-3 py-6 text-center text-sm text-destructive">{candidates.error.message}</li>
                ) : rows.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-muted-foreground">{t("dialog.noResults")}</li>
                ) : (
                  rows.map((row) => {
                    const selected = picked?._id === row._id;
                    return (
                      <li key={row._id} className="border-b last:border-b-0">
                        <button
                          type="button"
                          disabled={row.banned}
                          aria-pressed={selected}
                          onClick={() => setPicked(selected ? null : row)}
                          className={cn(
                            "flex w-full items-center gap-3 px-3 py-2.5 text-start outline-none transition-colors focus-visible:bg-muted disabled:cursor-not-allowed disabled:opacity-55",
                            selected ? "bg-primary/5" : "hover:bg-muted/60",
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{row.name || t("dialog.unnamed")}</span>
                            {row.hint && (
                              <span className="block truncate text-xs text-muted-foreground">
                                <LtrText>{row.hint}</LtrText>
                              </span>
                            )}
                          </span>
                          {row.banned ? (
                            <span className="shrink-0 text-xs font-medium text-destructive">{t("dialog.alreadyBanned")}</span>
                          ) : (
                            selected && <IconCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
              {picked && <p className="text-xs text-muted-foreground">{t("dialog.selected", { name: picked.name || picked.hint || "" })}</p>}
            </Field>
          </>
        )}

        <Field>
          <FieldLabel htmlFor="ban-reason">{t("dialog.reason")}</FieldLabel>
          <Textarea id="ban-reason" rows={3} value={reason} maxLength={200} placeholder={t("dialog.reasonPlaceholder")} onChange={(event) => setReason(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("dialog.reasonHint")}</p>
        </Field>

        {ban.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{ban.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={ban.isPending}>
          {common("cancel")}
        </Button>
        <Button variant="destructive" onClick={submit} disabled={!valid || ban.isPending}>
          {ban.isPending ? <Spinner /> : <IconBan />}
          {t("dialog.submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
