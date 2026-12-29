"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconBan, IconHistory, IconSearch, IconUserCheck } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type Author, type Member, useCommunityActions, useCommunityMembers } from "../_hooks/use-community";
import { AuthorLine, BanDialog, LogSheet } from "./shared";

export function MembersView() {
  const t = useTranslations("community.members");
  const [typed, setTyped] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [banning, setBanning] = useState<Author | null>(null);
  const [log, setLog] = useState<{ member: string; title: string } | null>(null);
  const members = useCommunityMembers(identifier);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <form
        className="flex flex-wrap gap-2 rounded-2xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setIdentifier(typed.trim());
        }}
      >
        <Input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={t("searchPlaceholder")} className="h-10 min-w-64 flex-1" dir="auto" />
        <Button type="submit" size="lg">
          <IconSearch />
          {t("search")}
        </Button>
        {identifier && (
          <Button
            type="button"
            size="lg"
            variant="ghost"
            onClick={() => {
              setTyped("");
              setIdentifier("");
            }}
          >
            {t("showBanned")}
          </Button>
        )}
      </form>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">{identifier ? t("result") : t("bannedList")}</h2>
        {members.isPending ? (
          <Skeleton className="h-28 rounded-2xl" />
        ) : !members.data?.length ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
            <IconBadge icon={identifier ? IconSearch : IconUserCheck} size="lg" />
            <p className="font-medium">{identifier ? t("notFound") : t("noBans")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{identifier ? t("notFoundHint") : t("noBansHint")}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {members.data.map((member) => (
              <MemberRow key={member.author.memberId} member={member} onBan={setBanning} onLog={() => setLog({ member: member.author.memberId, title: member.author.name })} />
            ))}
          </ul>
        )}
      </section>

      <BanDialog author={banning} onClose={() => setBanning(null)} />
      <LogSheet target={log} onClose={() => setLog(null)} />
    </div>
  );
}

function MemberRow({ member, onBan, onLog }: { member: Member; onBan: (author: Author) => void; onLog: () => void }) {
  const t = useTranslations("community.members");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const { unban } = useCommunityActions();
  const ban = member.ban;

  const lift = async () => {
    const ok = await confirm({ title: t("unbanTitle"), description: t("unbanHint", { name: member.author.name }), confirmLabel: t("unban") });
    if (ok) unban.mutate(member.author.memberId);
  };

  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4">
      <div className="min-w-64 flex-1">
        <AuthorLine author={member.author} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={member.strikes >= 3 ? "destructive" : member.strikes ? "warning" : "muted"}>{t("strikes", { count: member.strikes })}</Badge>
        {ban && (
          <Badge variant="destructive">
            <IconBan />
            {ban.permanent ? t("permanent") : t("until", { date: format.dateTime(new Date(ban.until!), { dateStyle: "medium" }) })}
          </Badge>
        )}
        {ban?.auto && <Badge variant="outline">{t("auto")}</Badge>}
      </div>
      {ban && (
        <p className="basis-full rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground" dir="auto">
          {ban.reason}
        </p>
      )}
      <div className="flex basis-full justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onLog}>
          <IconHistory />
          {t("history")}
        </Button>
        {can("COMMUNITY_WRITE") &&
          (ban ? (
            <Button variant="outline" size="sm" disabled={unban.isPending} onClick={lift}>
              {t("unban")}
            </Button>
          ) : (
            !member.author.staff && (
              <Button variant="destructive" size="sm" onClick={() => onBan(member.author)}>
                <IconBan />
                {t("ban")}
              </Button>
            )
          ))}
      </div>
    </li>
  );
}
