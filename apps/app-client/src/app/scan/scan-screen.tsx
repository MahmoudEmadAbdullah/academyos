"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconAlertTriangle, IconCamera, IconCircleCheck, IconLoader2, IconPhoto } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useFetch } from "@/hooks/core/use-fetch";

import PAPER_SCAN_LINK from "@/app/(platform)/platform/[platform]/exams/_graphql/queries/paper-scan-link";
import { type UploadState, useUploadByLink } from "@/app/(platform)/platform/[platform]/exams/_hooks/use-paper";

export function ScanScreen() {
  const t = useTranslations("paperScan");
  const fetchQuery = useFetch();
  const [token, setToken] = useState<string | null>(null);
  const [states, setStates] = useState<UploadState[]>([]);
  const [sent, setSent] = useState(0);
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("code");
    window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(code ?? "");
  }, []);

  const info = useQuery({
    queryKey: ["paper-scan-link", token],
    enabled: Boolean(token),
    retry: false,
    queryFn: () =>
      fetchQuery<{ paperScanLink: { data: { examTitle: string; expiresAt: string } } }>({
        query: PAPER_SCAN_LINK,
        variables: { token },
        anonymous: true,
      }).then((data) => data.paperScanLink.data),
  });
  const upload = useUploadByLink(token ?? "", setStates);

  const send = (list: FileList | null) => {
    if (!list?.length || upload.isPending) return;
    upload.mutate(Array.from(list), { onSuccess: (result) => setSent((count) => count + result.uploaded) });
  };

  if (token === null || (token && info.isPending)) return <Skeleton className="h-64 w-full max-w-md rounded-2xl" />;
  if (!token || info.isError || !info.data) {
    return (
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center">
        <IconAlertTriangle className="mx-auto size-8 text-warning" aria-hidden="true" />
        <p className="mt-2 font-medium">{t("invalidTitle")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("invalidHint")}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-4">
      <section className="rounded-2xl border bg-card p-5 text-center">
        <p className="text-sm text-muted-foreground">{t("examLabel")}</p>
        <h1 className="mt-1 text-xl font-semibold">{info.data.examTitle}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t("tips")}</p>

        <div className="mt-4 grid gap-2">
          <Button size="lg" disabled={upload.isPending} onClick={() => camera.current?.click()}>
            <IconCamera data-icon="inline-start" />
            {t("takePhoto")}
          </Button>
          <Button variant="outline" disabled={upload.isPending} onClick={() => files.current?.click()}>
            <IconPhoto data-icon="inline-start" />
            {t("chooseFiles")}
          </Button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { send(event.target.files); event.target.value = ""; }} />
        <input ref={files} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(event) => { send(event.target.files); event.target.value = ""; }} />

        {sent > 0 && <p className="mt-4 text-sm font-medium text-success">{t("sent", { count: sent })}</p>}
      </section>

      {states.length > 0 && (
        <ul className="space-y-1 rounded-2xl border bg-card p-4 text-sm">
          {states.map((state, i) => (
            <li key={`${state.name}-${i}`} className="flex items-center gap-2">
              {state.status === "uploading" ? (
                <IconLoader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : state.status === "done" ? (
                <IconCircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <IconAlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
              )}
              <span className="min-w-0 truncate">{state.name}</span>
              {state.status === "failed" && <span className="text-destructive">{t("failed")}</span>}
            </li>
          ))}
        </ul>
      )}
      {upload.error && <p role="alert" className="text-sm text-destructive">{upload.error.message}</p>}
      <p className="text-center text-xs text-muted-foreground">{t("readingNote")}</p>
    </div>
  );
}
