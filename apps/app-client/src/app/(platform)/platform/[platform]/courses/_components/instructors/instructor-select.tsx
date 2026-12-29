"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";

import { type Instructor, useInstructorActions, useInstructors } from "../../_hooks/use-instructors";
import { InstructorDialog } from "./instructor-dialog";

const NEW = "__new__";

export function InstructorSelect({
  id,
  value,
  exclude = [],
  disabled,
  placeholder,
  onChange,
  className,
}: {
  id?: string;
  value: string;
  exclude?: string[];
  disabled?: boolean;
  placeholder?: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const t = useTranslations("instructors");
  const instructors = useInstructors();
  const { save } = useInstructorActions();
  const [creating, setCreating] = useState(false);

  const rows = (instructors.data ?? []).filter((row) => !exclude.includes(row._id));

  return (
    <>
      <NativeSelect
        id={id}
        className={className}
        value={value}
        disabled={disabled || instructors.isLoading}
        onChange={(event) => {
          if (event.target.value === NEW) return setCreating(true);
          onChange(event.target.value);
        }}
      >
        <option value="">{placeholder ?? t("pick")}</option>
        {rows.map((row) => (
          <option key={row._id} value={row._id}>
            {row.name}
          </option>
        ))}
        <option value={NEW}>{t("pickNew")}</option>
      </NativeSelect>

      <InstructorDialog
        open={creating}
        initial={null}
        pending={save.isPending}
        error={save.error?.message}
        onClose={() => {
          save.reset();
          setCreating(false);
        }}
        onSubmit={(input) =>
          save.mutate(input, {
            onSuccess: (data) => {
              const created = (data as { saveInstructor?: { instructor?: Instructor } }).saveInstructor?.instructor;
              setCreating(false);
              if (created) onChange(created._id);
            },
          })
        }
      />
    </>
  );
}
