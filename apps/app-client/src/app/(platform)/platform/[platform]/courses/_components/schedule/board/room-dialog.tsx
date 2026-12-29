"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { ROOM_LIMITS, type Room, useSaveRooms } from "../../../_hooks/use-schedule-templates";

export function NewRoomDialog({ rooms, onClose }: { rooms: Room[]; onClose: () => void }) {
  const t = useTranslations("schedule.board.roomDialog");
  const te = useTranslations("schedule.board.entry");
  const save = useSaveRooms();
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    save.mutate([...rooms.map((row) => ({ id: row._id, name: row.name, capacity: row.capacity })), { id: null, name: name.trim(), capacity }], {
      onSuccess: onClose,
      onError: (failure) => setError(failure.message),
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Field>
            <FieldLabel htmlFor="nr-name">{t("name")}</FieldLabel>
            <Input id="nr-name" value={name} maxLength={ROOM_LIMITS.name} placeholder={t("placeholder")} onChange={(event) => setName(event.target.value)} autoFocus />
          </Field>
          <Field>
            <FieldLabel htmlFor="nr-cap">{t("capacity")}</FieldLabel>
            <Input
              id="nr-cap"
              type="number"
              dir="ltr"
              min={1}
              value={capacity ?? ""}
              onChange={(event) => setCapacity(event.target.value ? Number(event.target.value) : null)}
            />
          </Field>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {te("cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending || !name.trim() || rooms.length >= ROOM_LIMITS.perPlatform}>
              {save.isPending ? <Spinner className="size-3.5" /> : null}
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
