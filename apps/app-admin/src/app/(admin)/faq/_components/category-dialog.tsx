"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { FAQ_PAGES, type FaqCategory, type FaqPage, newFaqKey, useFaqActions } from "../_hooks/use-faq";

export function CategoryDialog({ open, target, categories, onClose }: { open: boolean; target: FaqCategory | null; categories: FaqCategory[]; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body key={target?.key ?? "new"} target={target} categories={categories} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, categories, onClose }: { target: FaqCategory | null; categories: FaqCategory[]; onClose: () => void }) {
  const t = useTranslations("faq");
  const common = useTranslations("common");
  const { saveCategory } = useFaqActions();

  const [title, setTitle] = useState(target?.title ?? { ar: "", en: "" });
  const [pages, setPages] = useState<FaqPage[]>(target?.pages ?? [...FAQ_PAGES]);
  const [order, setOrder] = useState(String(target?.order ?? Math.max(0, ...categories.map((category) => category.order)) + 1));
  const [active, setActive] = useState(target?.active ?? true);

  const position = Number(order);
  const valid = Boolean(title.ar.trim() && title.en.trim()) && pages.length > 0 && Number.isInteger(position);

  const submit = () => {
    if (!valid) return;
    saveCategory.mutate(
      {
        key: target?.key ?? newFaqKey(title.en, categories.map((category) => category.key)),
        title: { ar: title.ar.trim(), en: title.en.trim() },
        pages,
        order: position,
        active,
        ...(target ? {} : { create: true }),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? "category.editTitle" : "category.createTitle")}</DialogTitle>
        <DialogDescription>{t("category.hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="faq-category-ar">{t("category.name")}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input id="faq-category-ar" autoFocus={!target} value={title.ar} maxLength={80} placeholder={t("form.arabic")} aria-label={t("form.arabic")} onChange={(event) => setTitle({ ...title, ar: event.target.value })} />
            <Input dir="ltr" value={title.en} maxLength={80} placeholder={t("form.english")} aria-label={t("form.english")} onChange={(event) => setTitle({ ...title, en: event.target.value })} />
          </div>
        </Field>

        <Field>
          <FieldLabel>{t("category.pages")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {FAQ_PAGES.map((page) => (
              <label
                key={page}
                className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-[[data-checked]]:border-primary has-[[data-checked]]:bg-primary/5"
              >
                <Checkbox checked={pages.includes(page)} onCheckedChange={() => setPages(pages.includes(page) ? pages.filter((entry) => entry !== page) : [...pages, page])} />
                {t(`page.${page}`)}
              </label>
            ))}
          </div>
          <p className={pages.length ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{t("category.pagesHint")}</p>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="faq-category-order">{t("form.order")}</FieldLabel>
            <Input id="faq-category-order" dir="ltr" inputMode="numeric" value={order} aria-invalid={!Number.isInteger(position)} onChange={(event) => setOrder(event.target.value)} />
          </Field>
          <label className="flex items-center justify-between gap-3 self-end rounded-xl border px-3 py-2 text-sm">
            {t("form.active")}
            <Switch checked={active} onCheckedChange={(checked) => setActive(Boolean(checked))} />
          </label>
        </div>

        {saveCategory.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{saveCategory.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={saveCategory.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || saveCategory.isPending}>
          {saveCategory.isPending && <Spinner />}
          {t(target ? "form.save" : "category.create")}
        </Button>
      </DialogFooter>
    </>
  );
}
