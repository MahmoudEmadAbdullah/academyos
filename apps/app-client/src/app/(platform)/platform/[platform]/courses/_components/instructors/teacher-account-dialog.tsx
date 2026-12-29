"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconBrandWhatsapp, IconCopy } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { ACTIVATE_ROUTE } from "@/lib/constants/auth.constant";

import { useTeamRoles } from "../../../settings/_hooks/use-team";
import { usePlatformCourses } from "../../_hooks/use-platform-courses";
import { type Instructor, type TeacherCode, useTeacherAccounts } from "../../_hooks/use-instructors";

export function TeacherAccountDialog({
  instructor,
  renewInvitation,
  onClose,
}: {
  instructor: Instructor | null;
  renewInvitation: string | null;
  onClose: () => void;
}) {
  const t = useTranslations("instructors.account");
  const open = instructor !== null;
  const roles = useTeamRoles(open);
  const courses = usePlatformCourses({ limit: 100 });
  const linked = (courses.data?.data ?? []).filter((course) => instructor && (course.instructors ?? []).includes(instructor._id));
  const { add, renew } = useTeacherAccounts();

  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState("");
  const [result, setResult] = useState<TeacherCode | null>(null);

  const assignable = (roles.data?.roles ?? []).filter((row) => row.assignable && !row.system);
  const pending = add.isPending || renew.isPending;
  const error = add.error?.message ?? renew.error?.message;

  const close = () => {
    add.reset();
    renew.reset();
    setIdentifier("");
    setRole("");
    setResult(null);
    onClose();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!instructor) return;
    if (renewInvitation) return renew.mutate(renewInvitation, { onSuccess: setResult });
    add.mutate(
      { name: instructor.name, identifier: identifier.trim(), role: role || assignable[0]?._id || "", instructor: instructor._id },
      { onSuccess: setResult },
    );
  };

  const link = result && typeof window !== "undefined"
    ? `${window.location.origin}${ACTIVATE_ROUTE}?${new URLSearchParams({ code: result.code, phone: result.identifier })}`
    : "";
  const message = result ? t("message", { name: instructor?.name ?? "", code: result.code, link }) : "";

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t(renewInvitation ? "renewTitle" : "title", { name: instructor?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("hint")}</DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl border bg-muted/40 p-4 text-center">
              <p className="text-xs text-muted-foreground">{t("codeLabel")}</p>
              <p dir="ltr" className="font-mono text-3xl font-semibold tracking-[0.25em]">
                {result.code.slice(0, 4)}-{result.code.slice(4)}
              </p>
              <p dir="ltr" className="text-sm text-muted-foreground">{result.identifier}</p>
              <p className="text-xs text-muted-foreground">{t("expires", { date: new Date(result.expiresAt).toLocaleString() })}</p>
            </div>
            <p className="text-sm text-muted-foreground">{t("once")}</p>
            <DialogFooter className="gap-2 sm:justify-start">
              <Button type="button" variant="outline" onClick={() => navigator.clipboard?.writeText(message)}>
                <IconCopy data-icon="inline-start" />
                {t("copy")}
              </Button>
              <Button
                type="button"
                variant="outline"
                nativeButton={false}
                render={<a href={`https://wa.me/${result.identifier.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" />}
              >
                <IconBrandWhatsapp data-icon="inline-start" />
                {t("whatsapp")}
              </Button>
              <Button type="button" onClick={close}>
                {t("done")}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {!renewInvitation && (
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="teacher-phone">{t("phone")}</FieldLabel>
                  <Input id="teacher-phone" dir="ltr" type="tel" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="h-11" />
                  <FieldDescription>{t("phoneHint")}</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="teacher-role">{t("role")}</FieldLabel>
                  {assignable.length ? (
                    <NativeSelect id="teacher-role" value={role || assignable[0]._id} onChange={(event) => setRole(event.target.value)} className="h-11">
                      {assignable.map((row) => (
                        <option key={row._id} value={row._id}>
                          {row.title}
                        </option>
                      ))}
                    </NativeSelect>
                  ) : (
                    <FieldDescription>{t("noRoles")}</FieldDescription>
                  )}
                </Field>
                <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
                  {linked.length
                    ? t("coursesAuto", { courses: linked.map((course) => course.title).join("، ") })
                    : t("coursesNone")}
                </p>
              </FieldGroup>
            )}
            {renewInvitation && <p className="text-sm text-muted-foreground">{t("renewHint")}</p>}
            {error && <FieldError>{error}</FieldError>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={pending || (!renewInvitation && (!identifier.trim() || !assignable.length))}>
                {pending && <Spinner />}
                {t(renewInvitation ? "renew" : "create")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
