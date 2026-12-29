"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconUserPlus } from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useFetch } from "@/hooks/core/use-fetch";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import ADD_STUDENT from "../_graphql/mutations/add-student";
import { useStudentGroups } from "../_hooks/use-access";

export function AddStudentDialog({ trigger }: { trigger?: (open: () => void) => React.ReactNode } = {}) {
  const t = useTranslations("students.add");
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [course, setCourse] = useState("");
  const [group, setGroup] = useState("");
  const [done, setDone] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () =>
      fetchQuery<{ addStudent: { message: string } }>({
        query: ADD_STUDENT,
        variables: {
          input: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            course: course || null,
            group: group || null,
          },
        },
      }).then((data) => data.addStudent.message),
    onSuccess: (message) => {
      setDone(message);
      for (const key of ["platform-students", "platform-students-summary", "student-groups"]) {
        void queryClient.invalidateQueries({ queryKey: [key, subdomain] });
      }
    },
  });

  const reset = () => {
    add.reset();
    setName("");
    setEmail("");
    setPhone("");
    setCourse("");
    setGroup("");
    setDone(null);
  };

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <IconUserPlus data-icon="inline-start" />
          {t("open")}
        </Button>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("hint")}</DialogDescription>
          </DialogHeader>

          {done ? (
            <div className="space-y-4">
              <p className="rounded-xl bg-success/10 p-4 text-sm text-success">{done}</p>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={reset}>
                  {t("another")}
                </Button>
                <Button type="button" onClick={() => setOpen(false)}>
                  {t("close")}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              className="space-y-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                add.mutate();
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="student-name">{t("name")}</FieldLabel>
                  <Input id="student-name" value={name} onChange={(event) => setName(event.target.value)} className="h-11" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="student-email">{t("email")}</FieldLabel>
                  <Input id="student-email" dir="ltr" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11" />
                  <FieldDescription>{t("emailHint")}</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="student-phone">{t("phone")}</FieldLabel>
                  <Input id="student-phone" dir="ltr" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11" />
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="student-course">{t("course")}</FieldLabel>
                    <NativeSelect id="student-course" value={course} onChange={(event) => setCourse(event.target.value)} className="h-11">
                      <option value="">{t("none")}</option>
                      {(courses.data?.data ?? []).map((row) => (
                        <option key={row._id} value={row._id}>
                          {row.title}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="student-group">{t("group")}</FieldLabel>
                    <NativeSelect id="student-group" value={group} onChange={(event) => setGroup(event.target.value)} className="h-11">
                      <option value="">{t("none")}</option>
                      {(groups.data ?? []).map((row) => (
                        <option key={row._id} value={row._id}>
                          {row.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                </div>
              </FieldGroup>
              {add.error && <FieldError>{add.error.message}</FieldError>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={add.isPending || !name.trim() || !email.trim()}>
                  {add.isPending && <Spinner />}
                  {t("submit")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
