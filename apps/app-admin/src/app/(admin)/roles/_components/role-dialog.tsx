"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { type AdminRole, useAdminActions, useAdminScopes } from "@/hooks/admins/use-admins";
import type { AdminScope } from "@/lib/constants/navigation.constant";

export function RoleDialog({ target, onClose }: { target: AdminRole | "new" | null; onClose: () => void }) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] max-w-2xl overflow-y-auto">
        {target !== null && <RoleBody key={target === "new" ? "new" : target._id} target={target} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

const readOf = (scope: AdminScope) => scope.replace(/_WRITE$/, "_READ") as AdminScope;
const writeOf = (scope: AdminScope) => scope.replace(/_READ$/, "_WRITE") as AdminScope;

function RoleBody({ target, onClose }: { target: AdminRole | "new"; onClose: () => void }) {
  const t = useTranslations("roles");
  const { access } = useAdmin();
  const catalog = useAdminScopes();
  const { createRole, updateRole } = useAdminActions();
  const editing = target === "new" ? null : target;

  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [scopes, setScopes] = useState<Set<AdminScope>>(new Set(editing?.scopes ?? []));

  const held = new Set(access.scopes);
  const grantable = (scope: AdminScope) => access.isSuperAdmin || held.has(scope as never);
  const known = new Set((catalog.data ?? []).flatMap((group) => group.domains.flatMap((domain) => domain.scopes.map((entry) => entry.scope))));

  const toggle = (scope: AdminScope, checked: boolean) => {
    const next = new Set(scopes);
    if (checked) {
      next.add(scope);
      if (scope.endsWith("_WRITE") && known.has(readOf(scope))) next.add(readOf(scope));
    } else {
      next.delete(scope);
      if (scope.endsWith("_READ")) next.delete(writeOf(scope));
    }
    setScopes(next);
  };

  const mutation = editing ? updateRole : createRole;
  const valid = name.trim().length >= 2;

  const save = () => {
    const payload = { name: name.trim(), description: description.trim(), scopes: [...scopes] };
    if (editing) updateRole.mutate({ id: editing._id, ...payload }, { onSuccess: onClose });
    else createRole.mutate(payload, { onSuccess: onClose });
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{editing ? t("editTitle") : t("createTitle")}</DialogTitle>
        <DialogDescription>{t("dialogHint")}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="role-name">{t("name")}</FieldLabel>
          <Input id="role-name" dir="ltr" value={name} maxLength={40} placeholder="BILLING_REVIEWER" onChange={(event) => setName(event.target.value.toUpperCase())} />
        </Field>
        <Field>
          <FieldLabel htmlFor="role-description">{t("description")}</FieldLabel>
          <Textarea id="role-description" rows={1} value={description} maxLength={200} onChange={(event) => setDescription(event.target.value)} />
        </Field>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">{t("scopes")}</p>
        {catalog.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : catalog.isError ? (
          <p className="text-sm text-destructive">{catalog.error.message}</p>
        ) : (
          catalog.data.map((group) => (
            <section key={group.title} className="rounded-2xl border bg-card p-4">
              <h3 className="text-sm font-semibold text-muted-foreground">{group.title}</h3>
              <div className="mt-3 space-y-4">
                {group.domains.map((domain) => (
                  <div key={domain.title} className="space-y-2">
                    <p className="text-sm font-medium">{domain.title}</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {domain.scopes.map((entry) => {
                        const allowed = grantable(entry.scope);
                        return (
                          <li key={entry.scope}>
                            <label className={allowed ? "flex cursor-pointer items-start gap-2.5 text-sm" : "flex items-start gap-2.5 text-sm text-muted-foreground"}>
                              <Checkbox
                                className="mt-0.5"
                                checked={scopes.has(entry.scope)}
                                disabled={!allowed}
                                onCheckedChange={(checked) => toggle(entry.scope, checked === true)}
                              />
                              <span>
                                {entry.description}
                                {!allowed && <span className="ms-1 text-xs">· {t("notYours")}</span>}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {mutation.error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{mutation.error.message}</AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        <Button variant="outline" disabled={mutation.isPending} onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button disabled={!valid || mutation.isPending} onClick={save}>
          {mutation.isPending && <Spinner />}
          {editing ? t("save") : t("create")}
        </Button>
      </DialogFooter>
    </>
  );
}
