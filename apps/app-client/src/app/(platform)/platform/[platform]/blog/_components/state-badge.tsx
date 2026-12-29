"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import type { BlogPostState } from "../_hooks/use-blog";

const TONE: Record<BlogPostState, string> = {
  published: "bg-success/10 text-success",
  scheduled: "bg-primary/10 text-primary",
  draft: "bg-muted text-muted-foreground",
};

export function StateBadge({ state, className }: { state: BlogPostState; className?: string }) {
  const t = useTranslations("blog");
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[state], className)}>{t(`state.${state}`)}</span>;
}
