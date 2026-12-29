"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconPlus, IconTrash } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { THEME_TAG_MAX_LENGTH, THEME_TAGS_MAX, type Theme, type ThemeTag, useThemeActions } from "../_hooks/use-themes";

const isUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const KEY_PATTERN = /^[a-z][a-z0-9-]{2,59}$/;

export function ThemeDialog({ target, onClose, onCreated }: { target: Theme | "new" | null; onClose: () => void; onCreated?: (id: string) => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {target && <Body key={target === "new" ? "new" : target._id} theme={target === "new" ? null : target} onClose={onClose} onCreated={onCreated} />}
      </DialogContent>
    </Dialog>
  );
}

function Body({ theme, onClose, onCreated }: { theme: Theme | null; onClose: () => void; onCreated?: (id: string) => void }) {
  const t = useTranslations("themes.form");
  const common = useTranslations("common");
  const { create, update } = useThemeActions();

  const [key, setKey] = useState(theme?.key ?? "");
  const [name, setName] = useState(theme?.name ?? "");
  const [description, setDescription] = useState(theme?.description ?? "");
  const [nameEn, setNameEn] = useState(theme?.nameEn ?? "");
  const [descriptionEn, setDescriptionEn] = useState(theme?.descriptionEn ?? "");
  const [tags, setTags] = useState<ThemeTag[]>(theme?.tags ?? []);
  const [demoUrl, setDemoUrl] = useState(theme?.demoUrl ?? "");

  const keyValid = Boolean(theme) || KEY_PATTERN.test(key);
  const demoValid = !demoUrl.trim() || isUrl(demoUrl.trim());
  const tagsValid = tags.every((tag) => Boolean(tag.ar.trim()) === Boolean(tag.en.trim()));
  const valid = keyValid && name.trim().length > 0 && demoValid && tagsValid;
  const pending = create.isPending || update.isPending;
  const error = create.error ?? update.error;

  const submit = () => {
    if (!valid) return;
    if (theme)
      return update.mutate(
        {
          theme: theme._id,
          name: name.trim(),
          description: description.trim(),
          nameEn: nameEn.trim(),
          descriptionEn: descriptionEn.trim(),
          tags: tags.map((tag) => ({ ar: tag.ar.trim(), en: tag.en.trim() })).filter((tag) => tag.ar),
          demoUrl: demoUrl.trim(),
        },
        { onSuccess: onClose },
      );
    create.mutate(
      { key, name: name.trim(), description: description.trim() || undefined },
      {
        onSuccess: (created) => {
          onClose();
          onCreated?.(created._id);
        },
      },
    );
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(theme ? "editTitle" : "createTitle")}</DialogTitle>
        <DialogDescription>{t(theme ? "editHint" : "createHint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {!theme && (
          <Field>
            <FieldLabel htmlFor="theme-key">{t("key")}</FieldLabel>
            <Input
              id="theme-key"
              dir="ltr"
              autoFocus
              value={key}
              maxLength={60}
              placeholder="modern-academy"
              aria-invalid={key.length > 0 && !keyValid}
              onChange={(event) => setKey(event.target.value.toLowerCase().trim())}
            />
            <p className={key.length > 0 && !keyValid ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{t("keyHint")}</p>
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="theme-name">{t("name")}</FieldLabel>
          <Input id="theme-name" value={name} maxLength={120} autoFocus={Boolean(theme)} onChange={(event) => setName(event.target.value)} />
        </Field>

        <Field>
          <FieldLabel htmlFor="theme-description">{t("description")}</FieldLabel>
          <Textarea id="theme-description" rows={3} value={description} maxLength={500} onChange={(event) => setDescription(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("descriptionHint")}</p>
        </Field>

        {theme && (
          <>
            <div className="border-t pt-4">
              <p className="text-sm font-medium">{t("showcaseTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("showcaseHint")}</p>
            </div>

            <Field>
              <FieldLabel htmlFor="theme-name-en">{t("nameEn")}</FieldLabel>
              <Input id="theme-name-en" dir="ltr" value={nameEn} maxLength={120} onChange={(event) => setNameEn(event.target.value)} />
            </Field>

            <Field>
              <FieldLabel htmlFor="theme-description-en">{t("descriptionEn")}</FieldLabel>
              <Textarea id="theme-description-en" dir="ltr" rows={3} value={descriptionEn} maxLength={500} onChange={(event) => setDescriptionEn(event.target.value)} />
            </Field>

            <Field>
              <FieldLabel>{t("tags")}</FieldLabel>
              <div className="space-y-2">
                {tags.map((tag, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      aria-label={t("tagAr")}
                      placeholder={t("tagAr")}
                      value={tag.ar}
                      maxLength={THEME_TAG_MAX_LENGTH}
                      onChange={(event) => setTags((list) => list.map((item, i) => (i === index ? { ...item, ar: event.target.value } : item)))}
                    />
                    <Input
                      dir="ltr"
                      aria-label={t("tagEn")}
                      placeholder={t("tagEn")}
                      value={tag.en}
                      maxLength={THEME_TAG_MAX_LENGTH}
                      onChange={(event) => setTags((list) => list.map((item, i) => (i === index ? { ...item, en: event.target.value } : item)))}
                    />
                    <Button variant="ghost" size="icon" aria-label={t("removeTag")} onClick={() => setTags((list) => list.filter((_, i) => i !== index))}>
                      <IconTrash />
                    </Button>
                  </div>
                ))}
                {tags.length < THEME_TAGS_MAX && (
                  <Button variant="outline" size="sm" onClick={() => setTags((list) => [...list, { ar: "", en: "" }])}>
                    <IconPlus data-icon="inline-start" />
                    {t("addTag")}
                  </Button>
                )}
              </div>
              <p className={tagsValid ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{t("tagsHint", { max: THEME_TAGS_MAX })}</p>
            </Field>

            <Field>
              <FieldLabel htmlFor="theme-demo">{t("demoUrl")}</FieldLabel>
              <Input
                id="theme-demo"
                dir="ltr"
                type="url"
                value={demoUrl}
                maxLength={300}
                placeholder="https://demo.academyos.example"
                aria-invalid={!demoValid}
                onChange={(event) => setDemoUrl(event.target.value)}
              />
              <p className={demoValid ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{t("demoUrlHint")}</p>
            </Field>
          </>
        )}

        {error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={pending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || pending}>
          {pending && <Spinner />}
          {t(theme ? "save" : "create")}
        </Button>
      </DialogFooter>
    </>
  );
}
