"use client";

import { useState } from "react";
import { IconBrandWhatsapp, IconCopy, IconDeviceMobile, IconLinkOff } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { useFetch } from "@/hooks/core/use-fetch";
import { SCAN_ROUTE } from "@/lib/constants/auth.constant";

import CREATE_PAPER_SCAN_LINK from "../_graphql/mutations/create-paper-scan-link";
import REVOKE_PAPER_SCAN_LINKS from "../_graphql/mutations/revoke-paper-scan-links";
import { useExamAction } from "../_hooks/use-exam-action";

export function PaperScanLink({ exam }: { exam: string }) {
  const t = useTranslations("exams.paper.link");
  const format = useFormatter();
  const fetchQuery = useFetch();
  const revoke = useExamAction(REVOKE_PAPER_SCAN_LINKS, []);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const create = async () => {
    setPending(true);
    setError(null);
    try {
      const { createPaperScanLink } = await fetchQuery<{ createPaperScanLink: { data: { token: string; expiresAt: string } } }>({
        query: CREATE_PAPER_SCAN_LINK,
        variables: { exam },
      });
      const { token, expiresAt } = createPaperScanLink.data;
      setLink({ url: `${window.location.origin}${SCAN_ROUTE}#code=${token}`, expiresAt });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <IconDeviceMobile className="size-6 text-icon" aria-hidden="true" />
        {t("title")}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{t("hint")}</p>

      {link ? (
        <div className="mt-3 space-y-2">
          <Input readOnly dir="ltr" value={link.url} onFocus={(event) => event.currentTarget.select()} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await navigator.clipboard?.writeText(link.url).catch(() => undefined);
                setCopied(true);
              }}
            >
              <IconCopy data-icon="inline-start" />
              {copied ? t("copied") : t("copy")}
            </Button>
            <Button variant="outline" size="sm" render={<a href={`https://wa.me/?text=${encodeURIComponent(link.url)}`} target="_blank" rel="noreferrer" />}>
              <IconBrandWhatsapp data-icon="inline-start" />
              {t("whatsapp")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              disabled={revoke.isPending}
              onClick={() => revoke.mutate({ exam }, { onSuccess: () => setLink(null) })}
            >
              <IconLinkOff data-icon="inline-start" />
              {t("revoke")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("expires", { at: format.dateTime(new Date(link.expiresAt), { timeStyle: "short", dateStyle: "short" }) })}
          </p>
        </div>
      ) : (
        <Button className="mt-3" variant="outline" disabled={pending} onClick={create}>
          <IconDeviceMobile data-icon="inline-start" />
          {t("create")}
        </Button>
      )}
      {(error ?? revoke.error?.message) && <p role="alert" className="mt-2 text-sm text-destructive">{error ?? revoke.error?.message}</p>}
    </section>
  );
}
