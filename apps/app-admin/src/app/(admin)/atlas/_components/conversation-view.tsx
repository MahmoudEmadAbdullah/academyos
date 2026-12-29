"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconArrowRight, IconBan, IconCircleCheck, IconCircleX, IconDots, IconSparkles, IconTrash, IconUser } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { useAtlasFormat } from "../_hooks/use-atlas-format";
import { type AtlasMessage, useAtlasActions, useAtlasConversation } from "../_hooks/use-atlas";
import { BanDialog, type BanPreset } from "./ban-dialog";

export function ConversationView({ id }: { id: string }) {
  const t = useTranslations("atlas");
  const f = useAtlasFormat();
  const router = useRouter();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("ATLAS_WRITE");

  const [banning, setBanning] = useState<BanPreset | null>(null);
  const detail = useAtlasConversation(id);
  const { removeConversation } = useAtlasActions();

  if (detail.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconAlertTriangle} size="lg" />
          <p className="font-medium">{t("errorTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{detail.error?.message ?? t("error")}</p>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/atlas/conversations" />}>
            {t("conversation.back")}
          </Button>
        </div>
      </section>
    );
  }

  const { conversation, messages, truncated } = detail.data;
  const title = conversation.title || t("conversations.untitled");

  const remove = async () => {
    const ok = await confirm({ title: t("conversation.deleteTitle"), description: t("conversation.deleteHint"), confirmLabel: t("conversation.delete"), destructive: true });
    if (ok) removeConversation.mutate(conversation._id, { onSuccess: () => router.push("/atlas/conversations") });
  };

  const stats = [
    { label: t("conversations.col.messages"), value: f.number(conversation.messageCount) },
    { label: t("conversations.col.tokens"), value: f.number(conversation.totalTokens) },
    { label: t("conversations.col.cost"), value: f.cost(conversation.costUsd) },
    { label: t("conversations.col.state"), value: t(`conversations.state.${conversation.deleted ? "deleted" : "active"}`) },
  ];

  return (
    <div className="space-y-6">
      <Link
        href="/atlas/conversations"
        className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
        {t("conversation.back")}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight" dir="auto">
            {title}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {conversation.platform ? (
              <Link href={`/platforms/${conversation.platform._id}`} className="rounded underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                {conversation.platform.name} · <LtrText>{conversation.platform.subdomain}</LtrText>
              </Link>
            ) : (
              <span>{t("deletedPlatform")}</span>
            )}
            <span>{conversation.user.fullname || t("conversations.unnamed")}</span>
            <span>{f.moment(conversation.lastMessageAt)}</span>
          </p>
        </div>

        {canWrite && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("conversation.actions")}
              className="grid size-9 place-items-center rounded-lg border text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
            >
              <IconDots className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem onClick={() => setBanning({ kind: "USER", target: conversation.user._id, name: conversation.user.fullname || t("conversations.unnamed") })}>
                <IconBan />
                {t("conversation.banUser")}
              </DropdownMenuItem>
              {conversation.platform && (
                <DropdownMenuItem onClick={() => setBanning({ kind: "PLATFORM", target: conversation.platform!._id, name: conversation.platform!.name })}>
                  <IconBan />
                  {t("conversation.banPlatform")}
                </DropdownMenuItem>
              )}
              {!conversation.deleted && (
                <DropdownMenuItem variant="destructive" onClick={remove}>
                  <IconTrash />
                  {t("conversation.delete")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      {removeConversation.error && (
        <p className="text-sm text-destructive" role="alert">
          {removeConversation.error.message}
        </p>
      )}

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border bg-card px-5 py-4">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className="rounded-2xl border bg-card">
        <h2 className="border-b px-5 py-4 text-base font-semibold">{t("conversation.messages")}</h2>
        {truncated && <p className="border-b bg-muted/40 px-5 py-2.5 text-xs text-muted-foreground">{t("conversation.truncated", { count: messages.length })}</p>}
        {messages.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("conversation.empty")}</p>
        ) : (
          <ol className="space-y-3 p-5">
            {messages.map((message) => (
              <Message key={message._id} message={message} />
            ))}
          </ol>
        )}
      </section>

      <BanDialog open={Boolean(banning)} preset={banning} onClose={() => setBanning(null)} />
    </div>
  );
}

function Message({ message }: { message: AtlasMessage }) {
  const t = useTranslations("atlas.conversation");
  const f = useAtlasFormat();
  const fromUser = message.role === "user";
  const Icon = fromUser ? IconUser : IconSparkles;

  return (
    <li className={cn("rounded-xl border px-4 py-3", fromUser ? "border-primary/20 bg-primary/5" : "bg-background")}>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
        <Icon className={cn("size-4 shrink-0", fromUser ? "text-primary" : "text-icon")} aria-hidden="true" />
        <span className="font-medium text-foreground">{t(fromUser ? "roleUser" : "roleAtlas")}</span>
        <span>{f.moment(message.createdAt)}</span>
        {(message.status === "stopped" || message.status === "failed") && (
          <Badge variant={message.status === "failed" ? "destructive" : "warning"}>{t(`status.${message.status}`)}</Badge>
        )}
        {message.aiModel && (
          <Badge variant="muted" className="font-mono" dir="ltr">
            {message.aiModel}
          </Badge>
        )}
        {message.totalTokens != null && <span className="tabular-nums">{t("tokens", { count: f.number(message.totalTokens) })}</span>}
        {message.costUsd != null && <span className="tabular-nums">{f.cost(message.costUsd)}</span>}
      </p>

      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed" dir="auto">
        {message.content}
      </p>

      {message.toolCalls.length > 0 && (
        <ul className="mt-3 space-y-1 border-t pt-3" aria-label={t("tools")}>
          {message.toolCalls.map((call, index) => (
            <li key={index} className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
              {call.ok ? <IconCircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" /> : <IconCircleX className="size-4 shrink-0 text-destructive" aria-hidden="true" />}
              <span className="sr-only">{t(call.ok ? "toolOk" : "toolFailed")}</span>
              <span className="font-mono" dir="ltr">
                {call.name}
              </span>
              {call.durationMs != null && (
                <span className="tabular-nums text-muted-foreground" dir="ltr">
                  {call.durationMs}ms
                </span>
              )}
              {call.error && (
                <span className="text-destructive" dir="auto">
                  {call.error}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
