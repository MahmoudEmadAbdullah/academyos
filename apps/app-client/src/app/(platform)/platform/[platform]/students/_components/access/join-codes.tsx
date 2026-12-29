"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCheck, IconCopy } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { JoinCode } from "@/lib/types/platforms";

import { endOfDay } from "../../_hooks/use-access";

export function JoinCodes({
  codes,
  editable,
  pending,
  error,
  onCreate,
  onDisable,
}: {
  codes: JoinCode[];
  editable: boolean;
  pending: boolean;
  error?: string | null;
  onCreate: (input: { maxUses: number; expiresAt: string }) => void;
  onDisable: (code: string) => void;
}) {
  const t = useTranslations("access");
  const date = useDateFormat();
  const confirm = useConfirm();
  const [copied, setCopied] = useState<string | null>(null);

  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxUses, setMaxUses] = useState("50");
  const [expires, setExpires] = useState(() => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));

  const status = (code: JoinCode) =>
    code.active
      ? { label: t("codeActive"), variant: "success" as const }
      : code.disabled
        ? { label: t("codeDisabled"), variant: "muted" as const }
        : code.uses >= code.maxUses
          ? { label: t("codeFull"), variant: "warning" as const }
          : { label: t("codeExpired"), variant: "muted" as const };

  return (
    <div className="space-y-3">
      {codes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noCodes")}</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {codes.map((code) => {
            const state = status(code);
            return (
              <li key={code._id} className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm">
                <code className="font-mono text-base font-semibold tracking-widest" dir="ltr">
                  {code.code}
                </code>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("copy")}
                  onClick={() => {
                    void navigator.clipboard?.writeText(code.code);
                    setCopied(code._id);
                  }}
                >
                  {copied === code._id ? <IconCheck /> : <IconCopy />}
                </Button>
                <Badge variant={state.variant}>{state.label}</Badge>
                <span className="text-xs text-muted-foreground">{t("uses", { uses: code.uses, max: code.maxUses })}</span>
                <span className="ms-auto text-xs text-muted-foreground">
                  {t("expiresAt")} {date.long(code.expiresAt)}
                </span>
                {editable && code.active && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={pending}
                    onClick={async () => {
                      const ok = await confirm({
                        title: t("disableCode"),
                        description: t("disableCodeConfirm"),
                        confirmLabel: t("disableCode"),
                        destructive: true,
                      });
                      if (ok) onDisable(code._id);
                    }}
                  >
                    {t("disableCode")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editable && (
        <form
          className="flex flex-wrap items-end gap-2 rounded-lg border border-dashed p-3"
          onSubmit={(event) => {
            event.preventDefault();
            onCreate({ maxUses: Number(maxUses), expiresAt: endOfDay(expires) });
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{t("maxUses")}</span>
            <Input
              type="number"
              min={1}
              max={5000}
              value={maxUses}
              onChange={(event) => setMaxUses(event.target.value)}
              className="w-28"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{t("expiresAt")}</span>
            <Input
              type="date"
              min={today}
              value={expires}
              onChange={(event) => setExpires(event.target.value)}
              className="w-44"
              required
            />
          </label>
          <Button type="submit" disabled={pending || !expires || Number(maxUses) < 1} className="ms-auto">
            {t("newCode")}
          </Button>
          {error && <FieldError className="w-full">{error}</FieldError>}
        </form>
      )}
    </div>
  );
}
