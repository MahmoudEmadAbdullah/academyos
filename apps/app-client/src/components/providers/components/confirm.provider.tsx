"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ConfirmRequest = {
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
};

const ConfirmContext = createContext<((request: ConfirmRequest) => Promise<boolean>) | null>(
  null,
);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations("common");
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const resolver = useRef<((answer: boolean) => void) | null>(null);

  const settle = useCallback((answer: boolean) => {
    resolver.current?.(answer);
    resolver.current = null;
    setRequest(null);
  }, []);

  const confirm = useCallback((next: ConfirmRequest) => {
    resolver.current?.(false);
    setRequest(next);

    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      <Dialog open={request !== null} onOpenChange={(open) => !open && settle(false)}>
        {request && (
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>{request.title}</DialogTitle>
              {request.description && (
                <DialogDescription>{request.description}</DialogDescription>
              )}
            </DialogHeader>

            <DialogFooter>
              <Button variant="ghost" onClick={() => settle(false)}>
                {t("cancel")}
              </Button>
              <Button
                variant={request.destructive ? "destructive" : "default"}
                onClick={() => settle(true)}
              >
                {request.confirmLabel ?? t("confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) {
    throw new Error("useConfirm لازم يتنادى جوّه ConfirmProvider");
  }
  return confirm;
}
