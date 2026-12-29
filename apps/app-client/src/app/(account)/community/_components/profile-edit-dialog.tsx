"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPlus, IconShieldCheck, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import {
  canInteract,
  COMMUNITY_LIMITS,
  COMMUNITY_LINK_KINDS,
  COMMUNITY_PROFILE_LIMITS,
  type CommunityHome,
  type CommunityLink,
  type CommunityLinkKind,
  type CommunityProfile,
  useSaveCommunityProfile,
} from "../_hooks/use-community";
import { LINK_ICON } from "./link-icons";
import { MemberCover } from "./member-cover";

export function ProfileEditDialog({
  home,
  profile,
  open,
  onClose,
}: {
  home: CommunityHome;
  profile?: CommunityProfile | null;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("community.profileEdit");
  const save = useSaveCommunityProfile();
  const me = home.me.member;
  const source = profile?.pending && profile.pending.state !== "rejected" ? profile.pending : null;

  const [name, setName] = useState(home.me.displayName ?? "");
  const [headline, setHeadline] = useState(source?.headline ?? me?.headline ?? "");
  const [bio, setBio] = useState(source?.bio ?? profile?.bio ?? "");
  const [links, setLinks] = useState<CommunityLink[]>(source?.links ?? profile?.links ?? []);
  const [platform, setPlatform] = useState(home.me.showcasePlatform ?? "");

  const preview = name.trim() || me?.name || "";
  const active = canInteract(home);
  const textual = active && headline.trim() !== (me?.headline ?? "") || bio.trim() !== (profile?.bio ?? "") || JSON.stringify(links) !== JSON.stringify(profile?.links ?? []);

  const updateLink = (index: number, patch: Partial<CommunityLink>) => setLinks((rows) => rows.map((row, at) => (at === index ? { ...row, ...patch } : row)));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <div className="relative">
          <MemberCover seed={me?._id ?? "me"} className="h-24 rounded-t-xl" />
          <div className="absolute -bottom-9 start-5 rounded-full ring-4 ring-popover">
            <UserAvatar name={preview} src={me?.avatarUrl} className="size-[4.5rem]" />
          </div>
        </div>
        <div className="space-y-5 px-5 pt-12 pb-5">
          <DialogHeader className="text-start">
            <DialogTitle className="text-lg">{preview}</DialogTitle>
            <DialogDescription>{headline.trim() || t("headlinePlaceholder")}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">{t("name")}</span>
              <Input value={name} maxLength={COMMUNITY_LIMITS.displayName.max} placeholder={me?.name ?? ""} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">{t("platform")}</span>
              <NativeSelect value={platform} onChange={(event) => setPlatform(event.target.value)} disabled={!home.me.platforms.length}>
                <option value="">{t("noPlatform")}</option>
                {home.me.platforms.map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.name}
                  </option>
                ))}
              </NativeSelect>
            </label>
          </div>

          <label className="grid gap-1.5 text-sm">
            <span className="flex items-baseline justify-between font-medium">
              {t("headline")}
              <span dir="ltr" className="text-xs font-normal text-muted-foreground tabular-nums">
                {headline.trim().length} / {COMMUNITY_PROFILE_LIMITS.headline}
              </span>
            </span>
            <Input disabled={!active} value={headline} maxLength={COMMUNITY_PROFILE_LIMITS.headline} placeholder={t("headlinePlaceholder")} onChange={(event) => setHeadline(event.target.value)} dir="auto" />
          </label>

          <label className="grid gap-1.5 text-sm">
            <span className="flex items-baseline justify-between font-medium">
              {t("bio")}
              <span dir="ltr" className="text-xs font-normal text-muted-foreground tabular-nums">
                {bio.trim().length} / {COMMUNITY_PROFILE_LIMITS.bio}
              </span>
            </span>
            <Textarea disabled={!active} value={bio} maxLength={COMMUNITY_PROFILE_LIMITS.bio} placeholder={t("bioPlaceholder")} onChange={(event) => setBio(event.target.value)} className="min-h-28" dir="auto" />
          </label>

          <div className="space-y-2 text-sm">
            <p className="flex items-baseline justify-between font-medium">
              {t("links")}
              <span className="text-xs font-normal text-muted-foreground">{t("linksHint")}</span>
            </p>
            {links.map((link, index) => {
              const Icon = LINK_ICON[link.kind];
              return (
                <div key={index} className="flex items-center gap-2">
                  <div className="relative">
                    <Icon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-icon" aria-hidden="true" />
                    <NativeSelect value={link.kind} onChange={(event) => updateLink(index, { kind: event.target.value as CommunityLinkKind })} className="w-36 ps-8">
                      {COMMUNITY_LINK_KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {t(`kinds.${kind}`)}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                  <Input value={link.url} dir="ltr" placeholder={t(`placeholders.${link.kind}`)} onChange={(event) => updateLink(index, { url: event.target.value })} className="flex-1" />
                  <Button variant="ghost" size="icon-sm" aria-label={t("removeLink")} onClick={() => setLinks((rows) => rows.filter((_, at) => at !== index))}>
                    <IconTrash />
                  </Button>
                </div>
              );
            })}
            {active && links.length < COMMUNITY_PROFILE_LIMITS.links && (
              <Button variant="outline" size="sm" onClick={() => setLinks((rows) => [...rows, { kind: rows.length ? "linkedin" : "website", url: "" }])}>
                <IconPlus />
                {t("addLink")}
              </Button>
            )}
          </div>

          {!active && <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">{t("renewHint")}</p>}
          <p className={cn("flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-relaxed", textual ? "bg-primary/[0.06] text-foreground/80" : "bg-muted/50 text-muted-foreground")}>
            <IconShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            {t("review")}
          </p>

          {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}
        </div>
        <DialogFooter className="sticky bottom-0 border-t bg-popover px-5 py-3">
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={save.isPending}
            onClick={() =>
              save.mutate(
                {
                  displayName: name.trim(),
                  showcasePlatform: platform,
                  ...(textual ? { headline: headline.trim(), bio: bio.trim(), links: links.filter((row) => row.url.trim()) } : {}),
                },
                { onSuccess: onClose },
              )
            }
          >
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
