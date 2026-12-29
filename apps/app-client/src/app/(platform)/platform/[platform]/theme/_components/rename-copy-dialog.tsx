"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import type { InstalledTheme } from "@/lib/types/platforms";

export function RenameCopyDialog({ target, onClose, onRename }: { target: InstalledTheme | null; onClose: () => void; onRename: (id: string, name: string) => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">{target && <Body key={target._id} target={target} onClose={onClose} onRename={onRename} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, onClose, onRename }: { target: InstalledTheme; onClose: () => void; onRename: (id: string, name: string) => void }) {
  const t = useTranslations("theme");
  const [name, setName] = useState(target.name);
  const value = name.trim();
  const submit = () => {
    if (!value) return;
    if (value !== target.name) onRename(target._id, value);
    onClose();
  };

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">{t("renameCopy")}</DialogTitle>
      </DialogHeader>
      <Input autoFocus value={name} maxLength={60} aria-label={t("renameTitle")} onChange={(event) => setName(event.target.value)} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={!value}>
          {t("save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
