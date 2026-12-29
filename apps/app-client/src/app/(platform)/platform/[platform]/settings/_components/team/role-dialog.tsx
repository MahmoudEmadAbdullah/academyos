"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconLock, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import type { PlatformAction } from "@/lib/types/platforms";

import { type ActionGroup, type SaveRoleInput, type TeamRole, usePlatformActions } from "../../_hooks/use-team";
import { IMPLIED_READS } from "@/lib/constants/platform-actions.constant";

import { PRESET_KEYS, ROLE_PRESETS, type RolePreset } from "./role-presets";

export function RoleDialog({
  open,
  initial,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: TeamRole | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveRoleInput) => void;
}) {
  const catalog = usePlatformActions(open);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {open &&
          (catalog.data ? (
            <RoleForm initial={initial} groups={catalog.data} pending={pending} error={error} onSubmit={onSubmit} />
          ) : (
            <div className="space-y-3">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-64 rounded-xl" />
            </div>
          ))}
      </DialogContent>
    </Dialog>
  );
}

function RoleForm({
  initial,
  groups,
  pending,
  error,
  onSubmit,
}: {
  initial: TeamRole | null;
  groups: ActionGroup[];
  pending: boolean;
  error?: string | null;
  onSubmit: (input: SaveRoleInput) => void;
}) {
  const t = useTranslations("team");
  const { can } = usePlatform();
  const all = groups.flatMap((group) => group.domains.flatMap((domain) => domain.actions.map((entry) => entry.action)));

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [actions, setActions] = useState<Set<PlatformAction>>(() => new Set(initial?.actions ?? []));

  const toggle = (action: PlatformAction, on: boolean) =>
    setActions((current) => {
      const next = new Set(current);
      if (on) {
        next.add(action);
        const read = IMPLIED_READS[action];
        if (read && can(read)) next.add(read);
      } else {
        next.delete(action);
        for (const [write, read] of Object.entries(IMPLIED_READS)) if (read === action) next.delete(write as PlatformAction);
      }
      return next;
    });

  const applyPreset = (preset: RolePreset) => {
    setActions(new Set(ROLE_PRESETS[preset](all).filter((action) => can(action))));
    if (!title.trim()) setTitle(t(`preset.${preset}`));
  };

  const valid = title.trim().length > 0 && actions.size > 0;

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        onSubmit({ role: initial?._id, title: title.trim(), description: description.trim(), actions: [...actions] });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editRoleTitle") : t("newRoleTitle")}</DialogTitle>
        <DialogDescription>{t("roleDialogHint")}</DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="role-title">{t("roleName")}</FieldLabel>
          <Input id="role-title" value={title} maxLength={64} required placeholder={t("roleNamePlaceholder")} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="role-description">{t("roleDescription")}</FieldLabel>
          <Input id="role-description" value={description} maxLength={255} placeholder={t("roleDescriptionPlaceholder")} onChange={(event) => setDescription(event.target.value)} />
        </Field>
      </div>

      {!initial && (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <IconSparkles className="size-3.5" aria-hidden="true" />
            {t("presetsLabel")}
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESET_KEYS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-full border bg-background px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                {t(`preset.${preset}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="max-h-[42vh] space-y-4 overflow-y-auto rounded-xl border p-3">
        {groups.map((group) => (
          <fieldset key={group.title} className="space-y-2">
            <legend className="text-xs font-semibold text-muted-foreground">{group.title}</legend>
            <div className="divide-y rounded-lg border bg-card">
              {group.domains.map((domain) => (
                <div key={domain.title} className="grid grid-cols-1 gap-x-4 gap-y-2 p-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
                  <p className="text-sm font-medium">{domain.title}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {domain.actions.map((entry) => {
                      const allowed = can(entry.action);
                      return (
                        <label
                          key={entry.action}
                          title={allowed ? undefined : t("lockedAction")}
                          className={cn("flex items-center gap-2 text-sm", !allowed && "cursor-not-allowed text-muted-foreground")}
                        >
                          <Checkbox
                            checked={actions.has(entry.action)}
                            disabled={!allowed}
                            onCheckedChange={(next) => toggle(entry.action, Boolean(next))}
                          />
                          {entry.description}
                          {!allowed && <IconLock className="size-3.5" aria-hidden="true" />}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <p className={cn("text-xs", actions.size ? "text-muted-foreground" : "text-destructive")}>
        {actions.size ? t("selectedCount", { count: actions.size, total: all.length }) : t("selectOne")}
      </p>
      {initial && initial.members > 0 && <p className="text-xs text-warning">{t("roleAffects", { count: initial.members })}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={pending || !valid}>
          {pending && <Spinner data-icon="inline-start" />}
          {initial ? t("save") : t("createRole")}
        </Button>
      </DialogFooter>
    </form>
  );
}
