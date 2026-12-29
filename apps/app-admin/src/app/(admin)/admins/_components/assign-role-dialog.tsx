"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconSearch } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type AdminRole, type AdminUser, SUPER_ADMIN, useAdminActions, useAdminRoles } from "@/hooks/admins/use-admins";

export function AssignRoleDialog({ target, onClose }: { target: AdminUser | "new" | null; onClose: () => void }) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        {target !== null && <AssignBody key={target === "new" ? "new" : target._id} target={target} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function AssignBody({ target, onClose }: { target: AdminUser | "new"; onClose: () => void }) {
  const t = useTranslations("admins");
  const { access, user: me } = useAdmin();
  const roles = useAdminRoles();
  const { findCandidate, assign } = useAdminActions();

  const [identifier, setIdentifier] = useState("");
  const [found, setFound] = useState<AdminUser | null>(target === "new" ? null : target);
  const [role, setRole] = useState(target === "new" ? "" : (target.adminRole?._id ?? ""));

  const held = new Set(access.scopes);
  const grantable = (candidate: AdminRole) =>
    access.isSuperAdmin || (candidate.name !== SUPER_ADMIN && candidate.scopes.every((scope) => held.has(scope)));
  const options = (roles.data ?? []).filter(grantable);

  const lookup = () => {
    setFound(null);
    findCandidate.mutate(identifier.trim(), { onSuccess: (user) => setFound(user) });
  };

  const isSelf = found?._id === me._id;
  const notFound = findCandidate.isSuccess && !findCandidate.data;

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{target === "new" ? t("addTitle") : t("changeRoleTitle")}</DialogTitle>
        <DialogDescription>{target === "new" ? t("addHint") : t("changeRoleHint")}</DialogDescription>
      </DialogHeader>

      {target === "new" && (
        <Field>
          <FieldLabel htmlFor="admin-identifier">{t("identifier")}</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="admin-identifier"
              dir="ltr"
              value={identifier}
              placeholder={t("identifierPlaceholder")}
              onChange={(event) => setIdentifier(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && identifier.trim() && lookup()}
            />
            <Button variant="outline" disabled={!identifier.trim() || findCandidate.isPending} onClick={lookup}>
              {findCandidate.isPending ? <Spinner /> : <IconSearch data-icon="inline-start" />}
              {t("lookup")}
            </Button>
          </div>
          {notFound && <p className="text-sm text-muted-foreground">{t("notFound")}</p>}
          {findCandidate.error && <p className="text-sm text-destructive">{findCandidate.error.message}</p>}
        </Field>
      )}

      {found && (
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
          <UserAvatar name={found.fullname} src={found.avatarUrl} className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{found.fullname}</p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText numeric={!found.email}>{found.email ?? found.phone ?? ""}</LtrText>
            </p>
          </div>
          {found.adminRole && <span className="text-xs text-muted-foreground">{t("currentRole", { role: found.adminRole.name })}</span>}
        </div>
      )}

      {found && isSelf && (
        <Alert>
          <IconAlertCircle />
          <AlertDescription>{t("selfBlocked")}</AlertDescription>
        </Alert>
      )}

      {found && !isSelf && (
        <Field>
          <FieldLabel htmlFor="admin-role">{t("role")}</FieldLabel>
          <NativeSelect id="admin-role" value={role} disabled={roles.isPending} onChange={(event) => setRole(event.target.value)}>
            <option value="">{t("chooseRole")}</option>
            {options.map((option) => (
              <option key={option._id} value={option._id}>
                {option.name}
                {option.description ? ` — ${option.description}` : ""}
              </option>
            ))}
          </NativeSelect>
          {roles.isSuccess && !options.length && <p className="text-sm text-muted-foreground">{t("noGrantableRoles")}</p>}
        </Field>
      )}

      {assign.error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{assign.error.message}</AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        <Button variant="outline" disabled={assign.isPending} onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          disabled={!found || isSelf || !role || assign.isPending || role === found.adminRole?._id}
          onClick={() => found && assign.mutate({ user: found._id, role }, { onSuccess: onClose })}
        >
          {assign.isPending && <Spinner />}
          {t("assign")}
        </Button>
      </DialogFooter>
    </>
  );
}
