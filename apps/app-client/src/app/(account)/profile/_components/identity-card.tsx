"use client";

import { useState } from "react";
import { IconPencil as Pencil } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@academyos/frontend-shared/components/ui/card";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { AuthUser } from "@/lib/types/auth";

import { AvatarUpload } from "./avatar-upload";
import { IdentityForm } from "./identity-form";

export function IdentityCard({ user }: { user: AuthUser }) {
  const t = useTranslations("profile");
  const date = useDateFormat();
  const [editing, setEditing] = useState(false);

  const rows = [
    { label: t("gender"), value: user.gender === "MALE" ? t("male") : t("female") },
    { label: t("dateOfBirth"), value: date.long(user.dateOfBirth) },
    {
      label: t("language"),
      value: user.language === "AR" ? t("languageAr") : t("languageEn"),
    },
    { label: t("joined"), value: date.long(user.createdAt) },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3 space-y-0">
        <AvatarUpload user={user} />
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate text-base">{user.fullname}</CardTitle>
          <p className="text-xs text-muted-foreground">
            {user.role === "USER" ? t("roleUser") : user.role}
          </p>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" />
            {t("edit")}
          </Button>
        )}
      </CardHeader>

      <CardContent>
        {editing ? (
          <IdentityForm user={user} onDone={() => setEditing(false)} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {rows.map((row) => (
              <div key={row.label} className="space-y-1">
                <p className="text-xs text-muted-foreground">{row.label}</p>
                <p className="text-sm font-medium">{row.value}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
