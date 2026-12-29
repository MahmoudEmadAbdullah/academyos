"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type InviteResult, type TeamRole, useTeamActions } from "../../_hooks/use-team";
import { InviteLink } from "./invite-link";

export function InviteDialog({ open, roles, onClose }: { open: boolean; roles: TeamRole[]; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">{open && <InviteForm roles={roles} />}</DialogContent>
    </Dialog>
  );
}

function InviteForm({ roles }: { roles: TeamRole[] }) {
  const t = useTranslations("team");
  const { invite } = useTeamActions();
  const options = roles.filter((role) => role.assignable);
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState(options[0]?._id ?? "");
  const [result, setResult] = useState<InviteResult | null>(null);

  if (result) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{t("inviteSentTitle")}</DialogTitle>
          <DialogDescription dir="auto">{result.invitation.identifier}</DialogDescription>
        </DialogHeader>
        <InviteLink result={result} />
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setResult(null);
              setIdentifier("");
              invite.reset();
            }}
          >
            {t("inviteAnother")}
          </Button>
          <DialogClose render={<Button type="button" />}>{t("done")}</DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!identifier.trim() || !role) return;
        invite.mutate({ identifier: identifier.trim(), role }, { onSuccess: setResult });
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("inviteTitle")}</DialogTitle>
        <DialogDescription>{t("inviteHint")}</DialogDescription>
      </DialogHeader>

      {options.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t("inviteNoRoles")}</p>
      ) : (
        <>
          <Field>
            <FieldLabel htmlFor="invite-identifier">{t("identifier")}</FieldLabel>
            <Input
              id="invite-identifier"
              dir="ltr"
              value={identifier}
              required
              autoComplete="off"
              placeholder="name@example.com · +201012345678"
              className="text-start"
              onChange={(event) => setIdentifier(event.target.value)}
            />
            <FieldDescription>{t("identifierHint")}</FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-role">{t("role")}</FieldLabel>
            <NativeSelect id="invite-role" value={role} onChange={(event) => setRole(event.target.value)}>
              {options.map((option) => (
                <option key={option._id} value={option._id}>
                  {option.title}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </>
      )}

      {invite.error && <p className="text-sm text-destructive">{invite.error.message}</p>}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={invite.isPending || !identifier.trim() || !role}>
          {invite.isPending && <Spinner data-icon="inline-start" />}
          {t("sendInvite")}
        </Button>
      </DialogFooter>
    </form>
  );
}
