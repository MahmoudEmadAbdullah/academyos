"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconMailPlus, IconUpload, IconX } from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useFetch } from "@/hooks/core/use-fetch";

import CANCEL_STUDENT_INVITE from "../_graphql/mutations/cancel-student-invite";
import INVITE_STUDENTS from "../_graphql/mutations/invite-students";
import STUDENT_INVITES from "../_graphql/queries/student-invites";
import { useStudentGroups } from "../_hooks/use-access";

const MAX_EMAILS = 500;
const EMAIL_IN_TEXT = /[^\s,;<>"'()]+@[^\s,;<>"'()]+\.[^\s,;<>"'()]{2,}/g;

type InviteResult = { invited: number; added: number; pending: number; invalid: string[] };
type PendingInvite = { _id: string; email: string; group: { _id: string; name: string; color: string | null } | null; createdAt: string };

export function InviteStudentsDialog() {
  const t = useTranslations("invites");
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [group, setGroup] = useState("");
  const [result, setResult] = useState<InviteResult | null>(null);

  const groups = useStudentGroups();
  const emails = useMemo(() => [...new Set((text.match(EMAIL_IN_TEXT) ?? []).map((email) => email.toLowerCase()))], [text]);

  const pending = useQuery({
    queryKey: ["student-invites", subdomain],
    enabled: open,
    queryFn: () =>
      fetchQuery<{ studentInvites: { invites: PendingInvite[] } }>({ query: STUDENT_INVITES }).then(
        (data) => data.studentInvites.invites,
      ),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["student-invites", subdomain] });
    void queryClient.invalidateQueries({ queryKey: ["student-groups", subdomain] });
    void queryClient.invalidateQueries({ queryKey: ["platform-students", subdomain] });
  };

  const invite = useMutation({
    mutationFn: () =>
      fetchQuery<{ inviteStudents: InviteResult }>({
        query: INVITE_STUDENTS,
        variables: { input: { emails, group: group || null } },
      }).then((data) => data.inviteStudents),
    onSuccess: (data) => {
      setResult(data);
      setText("");
      refresh();
    },
  });

  const cancel = useMutation({
    mutationFn: (id: string) => fetchQuery({ query: CANCEL_STUDENT_INVITE, variables: { invite: id } }),
    onSuccess: refresh,
  });

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    const found = (await file.text()).match(EMAIL_IN_TEXT) ?? [];
    setText((current) => [current.trim(), ...found].filter(Boolean).join("\n"));
    setResult(null);
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <IconMailPlus data-icon="inline-start" />
        {t("invite")}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
          </DialogHeader>

          <div className="max-h-[70vh] space-y-5 overflow-y-auto">
            <Field>
              <FieldLabel htmlFor="invite-emails">{t("emails")}</FieldLabel>
              <Textarea
                id="invite-emails"
                dir="ltr"
                rows={6}
                value={text}
                placeholder={"ahmed@example.com\nsara@example.com"}
                onChange={(event) => {
                  setText(event.target.value);
                  setResult(null);
                }}
              />
              <FieldDescription>
                {emails.length > MAX_EMAILS
                  ? t("tooMany", { max: MAX_EMAILS, count: emails.length })
                  : t("emailsHint", { count: emails.length })}
              </FieldDescription>
            </Field>

            <div className="flex flex-wrap items-end gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted/50">
                <IconUpload className="size-4" />
                {t("upload")}
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  onChange={(event) => {
                    void readFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>

              <Field className="min-w-48 flex-1">
                <FieldLabel htmlFor="invite-group">{t("group")}</FieldLabel>
                <NativeSelect id="invite-group" value={group} onChange={(event) => setGroup(event.target.value)}>
                  <option value="">{t("noGroup")}</option>
                  {(groups.data ?? []).map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>

            {invite.error && <p className="text-sm text-destructive">{invite.error.message}</p>}

            {result && (
              <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
                <p>{t("resultInvited", { count: result.invited })}</p>
                {result.added > 0 && <p>{t("resultAdded", { count: result.added })}</p>}
                {result.pending > 0 && <p>{t("resultPending", { count: result.pending })}</p>}
                {result.invalid.length > 0 && (
                  <p className="text-warning" dir="auto">
                    {t("resultInvalid", { list: result.invalid.join(" · ") })}
                  </p>
                )}
              </div>
            )}

            <Button disabled={!emails.length || emails.length > MAX_EMAILS || invite.isPending} onClick={() => invite.mutate()}>
              {invite.isPending && <Spinner data-icon="inline-start" />}
              {t("send", { count: emails.length })}
            </Button>

            <section className="space-y-2 border-t pt-4">
              <h3 className="text-sm font-medium">{t("pendingTitle", { count: pending.data?.length ?? 0 })}</h3>
              {pending.data?.length ? (
                <ul className="divide-y rounded-lg border">
                  {pending.data.map((row) => (
                    <li key={row._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 truncate" dir="ltr">
                        {row.email}
                      </span>
                      {row.group && <span className="shrink-0 text-xs text-muted-foreground">{row.group.name}</span>}
                      <button
                        type="button"
                        aria-label={t("cancelInvite", { email: row.email })}
                        disabled={cancel.isPending}
                        onClick={() => cancel.mutate(row._id)}
                        className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <IconX className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">{t("pendingEmpty")}</p>
              )}
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
