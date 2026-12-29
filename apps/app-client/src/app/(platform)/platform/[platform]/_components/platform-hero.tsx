import Link from "next/link";
import {
  IconExternalLink,
  IconPencil,
} from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import type { Platform } from "@/lib/types/platforms";
import { builderHref } from "@/lib/utils/platform-path";

import { HeroStats } from "./hero-stats";

export async function PlatformHero({ platform }: { platform: Platform }) {
  const t = await getTranslations("overview");
  const suspended = platform.status === "SUSPENDED";

  return (
    <section className="grid grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative isolate flex flex-col gap-5 overflow-hidden bg-gradient-to-b from-[var(--blue-700)] via-[var(--blue-500)] via-55% to-card dark:from-[var(--blue-600)] dark:via-[var(--blue-700)] px-6 py-6 pb-12 text-white lg:pb-6 lg:pe-[18%] lg:ltr:bg-gradient-to-r lg:rtl:bg-gradient-to-l sm:flex-row sm:items-center sm:px-8 sm:py-10">
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-[60%] end-[6%] -z-10 size-80 rounded-full border-[44px] border-white/[0.14] dark:border-white/[0.09] ltr:[mask-image:linear-gradient(to_right,black_62%,transparent_96%)] rtl:[mask-image:linear-gradient(to_left,black_62%,transparent_96%)]" />

        <SafeImage
          src={platform.logo?.fileUrl}
          alt={platform.name}
          className="size-[4.75rem] shrink-0 self-start rounded-[1.25rem] ring-[5px] ring-white/20 sm:self-auto"
          imgClassName="rounded-[1.25rem] bg-white object-cover"
          fallback={
            <span className="grid size-[4.75rem] shrink-0 place-items-center self-start rounded-[1.25rem] bg-white/15 text-3xl font-semibold ring-[5px] ring-white/20 sm:self-auto">
              {platform.name.trim().charAt(0)}
            </span>
          }
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-2xl font-bold tracking-tight sm:text-[1.65rem]">{platform.name}</h1>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-2.5 py-1 text-xs font-medium">
              <span className="relative flex size-2">
                {!suspended && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--success-400)] opacity-70 motion-reduce:hidden" />}
                <span className={suspended ? "relative inline-flex size-2 rounded-full bg-[var(--warning-400)]" : "relative inline-flex size-2 rounded-full bg-[var(--success-400)]"} />
              </span>
              {suspended ? t("suspended") : t("live")}
            </span>
          </div>

          <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-white/85">{platform.description?.trim() || t("noDescription")}</p>

          <a
            href={platform.url}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            className="inline-flex max-w-full items-center gap-1.5 rounded text-sm text-white underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60"
          >
            <LtrText>{platform.url.replace(/^https?:\/\//, "")}</LtrText>
            <IconExternalLink className="size-3.5 shrink-0" />
          </a>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 px-6 py-6 sm:px-8 sm:py-8">
        <HeroStats />

        <div className="flex flex-wrap gap-2.5">
          <Button nativeButton={false} render={<Link href={builderHref(platform.subdomain)} />}>
            <IconPencil className="size-4" />
            {t("openBuilder")}
          </Button>
          <Button nativeButton={false} variant="secondary" render={<a href={platform.url} target="_blank" rel="noreferrer" />}>
            <IconExternalLink className="size-4" />
            {t("visit")}
          </Button>
        </div>
      </div>
    </section>
  );
}
