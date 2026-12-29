"use client";

import { IconBrandWhatsapp, IconMailCheck } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { whatsappHref } from "@/lib/utils/whatsapp";

import type { InviteResult } from "../../_hooks/use-team";

export function InviteLink({ result }: { result: InviteResult }) {
  const t = useTranslations("team");
  const { platform } = usePlatform();
  const text = t("shareText", { platform: platform.name, link: result.link });
  const whatsapp =
    (result.invitation.channel === "PHONE" ? whatsappHref(result.invitation.identifier, text) : null) ??
    `https://wa.me/?text=${encodeURIComponent(text)}`;

  return (
    <div className="space-y-3 rounded-xl border border-success/30 bg-success/[0.06] p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <IconMailCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
        {result.message}
      </p>

      <div className="flex items-center gap-1 rounded-lg border bg-background ps-3">
        <span dir="ltr" className="min-w-0 flex-1 truncate py-2 font-mono text-xs text-muted-foreground">
          {result.link}
        </span>
        <CopyButton value={result.link} className="m-1" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t("linkOnce")}</p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a href={whatsapp} target="_blank" rel="noreferrer" />}
          className="border-[#25D366]/40 text-[#128C4B] hover:bg-[#25D366]/10 hover:text-[#128C4B] dark:text-[#3ddc84]"
        >
          <IconBrandWhatsapp data-icon="inline-start" />
          {t("shareWhatsapp")}
        </Button>
      </div>
    </div>
  );
}
