"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconArrowRight,
  IconBell,
  IconBellFilled,
  IconCheck,
  IconEye,
  IconFlag,
  IconLink,
  IconLock,
  IconPencil,
  IconPinFilled,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";

import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { ApiError } from "@/lib/apis/graphql-client";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import {
  canInteract,
  canPostIn,
  COMMUNITY_LIMITS,
  type CommunityAnswer,
  type CommunityHome,
  type CommunityPost,
  type CommunityTargetType,
  useAcceptCommunityAnswer,
  useAppealCommunityRejection,
  useCommunityHome,
  useCommunityPost,
  useCommunityProfile,
  useDeleteCommunityContent,
  useFollowCommunityPost,
  useMoreCommunityAnswers,
  useSaveCommunityAnswer,
  useVoteCommunity,
} from "../_hooks/use-community";
import { AnswerItem } from "./answer-item";
import { CommunityAuthor, Dot } from "./community-author";
import { CommunityBody } from "./community-body";
import { CommunityGate } from "./community-gate";
import { CommunityLayout } from "./community-layout";
import { FollowButton } from "./follow-button";
import { MemberCover } from "./member-cover";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { COMMUNITY_ROUTE, communityMemberHref, KIND_ICON } from "./community-meta";
import { RenewNotice } from "./renew-notice";
import { ReportDialog } from "./report-dialog";
import { StatusBanner } from "./status-banner";
import { TextComposer } from "./text-composer";
import { VoteControl } from "./vote-control";

export function PostView({ id }: { id: string }) {
  const home = useCommunityHome();
  return <CommunityGate query={home}>{(data) => <Post id={id} home={data} />}</CommunityGate>;
}

function Post({ id, home }: { id: string; home: CommunityHome }) {
  const t = useTranslations("community");
  const query = useCommunityPost(id);

  if (query.isPending) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (query.error || !query.data) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 py-16 text-center">
        <p className="font-medium">{missing ? t("post.missingTitle") : t("loadError")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{missing ? t("post.missingHint") : query.error?.message}</p>
        <Button nativeButton={false} render={<Link href={COMMUNITY_ROUTE} />} variant="outline" size="sm">
          {t("post.back")}
        </Button>
      </div>
    );
  }

  return (
    <CommunityLayout home={home} section="post" aside={query.data.author ? <AuthorCard post={query.data} home={home} /> : undefined}>
      <PostBody post={query.data} home={home} />
    </CommunityLayout>
  );
}

function AuthorCard({ post, home }: { post: CommunityPost; home: CommunityHome }) {
  const t = useTranslations("community.authorCard");
  const format = useFormatter();
  const author = post.author!;
  const mine = home.me.member?._id === author._id;
  const profile = useCommunityProfile(author._id);
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <MemberCover seed={author._id} className="h-16" />
      <div className="px-4 pb-4">
        <Link href={communityMemberHref(author._id)} className="relative z-10 -mt-8 block w-fit rounded-full bg-card ring-4 ring-card">
          <UserAvatar name={author.name} src={author.avatarUrl} className="size-16" />
        </Link>
        <Link href={communityMemberHref(author._id)} className="mt-2 block truncate font-semibold hover:text-primary">
          {author.name}
        </Link>
        {author.headline && <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{author.headline}</p>}
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {(["accepted", "answers", "followers"] as const).map((key) => {
            const value = key === "followers" ? author.counts.followers : author.stats[key];
            return (
              <div key={key} className="rounded-lg bg-muted/50 px-1 py-2">
                <dd className="text-sm font-semibold tabular-nums">{format.number(value)}</dd>
                <dt className="text-[0.625rem] text-muted-foreground">{t(key, { count: value })}</dt>
              </div>
            );
          })}
        </dl>
        {!mine && profile.data && <FollowButton member={author._id} following={profile.data.following} className="mt-3 w-full" />}
        <Button variant="ghost" size="sm" className="mt-1 w-full" nativeButton={false} render={<Link href={communityMemberHref(author._id)} />}>
          {t("profile")}
        </Button>
      </div>
    </section>
  );
}

function PostBody({ post, home }: { post: CommunityPost; home: CommunityHome }) {
  const t = useTranslations("community");
  const locale = useLocale();
  const format = useFormatter();
  const router = useRouter();
  const confirm = useConfirm();

  const vote = useVoteCommunity(post._id);
  const follow = useFollowCommunityPost();
  const accept = useAcceptCommunityAnswer();
  const remove = useDeleteCommunityContent();
  const appeal = useAppealCommunityRejection();
  const more = useMoreCommunityAnswers(post._id);
  const saveAnswer = useSaveCommunityAnswer();

  const [extra, setExtra] = useState<{ page: number; items: CommunityAnswer[]; hasMore: boolean } | null>(null);
  const [report, setReport] = useState<{ type: CommunityTargetType; id: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const params = useSearchParams();
  const [justSaved, setJustSaved] = useState(params.get("sent"));

  const banned = home.me.bannedPermanently || Boolean(home.me.bannedUntil);
  const canVote = canInteract(home);
  const canWrite = canPostIn(home, post.category?.key);
  const needsRenewal = home.access === "write" && !banned && !canVote;
  const published = !post.own || post.own.status === "published";
  const answers = [...post.answers.items, ...(extra?.items.filter((row) => !post.answers.items.some((first) => first._id === row._id)) ?? [])];
  const hasMore = extra ? extra.hasMore : post.answers.hasMore;
  const KindIcon = KIND_ICON[post.kind];
  const acceptsAnswers = published && !post.locked && (post.kind !== "announcement" || home.staff);

  const castVote = (type: "post" | "answer", targetId: string, value: number) =>
    vote.mutate(
      { type, id: targetId, value },
      {
        onSuccess: (result) =>
          setExtra((current) =>
            current && type === "answer"
              ? { ...current, items: current.items.map((row) => (row._id === targetId ? { ...row, myVote: result.myVote, counts: { ...row.counts, score: result.score } } : row)) }
              : current,
          ),
      },
    );

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const destroy = async () => {
    const ok = await confirm({ title: t("post.deleteTitle"), description: t("post.deleteHint"), confirmLabel: t("post.delete"), destructive: true });
    if (ok) remove.mutate({ type: "post", id: post._id }, { onSuccess: () => router.push(COMMUNITY_ROUTE) });
  };

  return (
    <div className="space-y-5">
      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href={COMMUNITY_ROUTE} className="inline-flex items-center gap-1 hover:text-foreground">
          <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
          {t("title")}
        </Link>
        {post.category && (
          <>
            <Dot />
            <Link href={`${COMMUNITY_ROUTE}?category=${post.category.key}`} className="inline-flex items-center gap-1 hover:text-foreground">
              <KindIcon className="size-4 text-icon" aria-hidden="true" />
              {pickText(post.category.name, locale)}
            </Link>
          </>
        )}
      </nav>

      <article className="overflow-hidden rounded-2xl border bg-card">
        <header className="space-y-4 border-b p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {post.pinned && (
              <Badge>
                <IconPinFilled />
                {t("card.pinned")}
              </Badge>
            )}
            {post.solved && <Badge variant="success">{t("card.solved")}</Badge>}
            {post.locked && (
              <Badge variant="muted">
                <IconLock />
                {t("card.locked")}
              </Badge>
            )}
            {post.featureStatus && <Badge variant={post.featureStatus === "shipped" ? "success" : "default"}>{t(`feature.${post.featureStatus}`)}</Badge>}
            {post.tags.map((tag) => (
              <Badge key={tag.key} variant="outline" bordered>
                {pickText(tag.name, locale)}
              </Badge>
            ))}
          </div>
          <h1 className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl" dir="auto">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CommunityAuthor member={post.author} at={post.createdAt} />
            <p className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <IconEye className="size-4" aria-hidden="true" />
              {t("post.views", { count: post.counts.views })}
              <Dot />
              {t("post.followers", { count: post.counts.followers })}
              {post.editedAt && (
                <>
                  <Dot />
                  {t("post.edited", { date: format.dateTime(new Date(post.editedAt), { day: "numeric", month: "short" }) })}
                </>
              )}
            </p>
          </div>
          {justSaved && post.own?.status === "published" && !post.own.revision && (
            <div role="status" className="flex items-center gap-3 rounded-xl border border-success/25 bg-success/[0.06] px-3.5 py-3 text-sm">
              <IconCheck className="size-[18px] shrink-0 text-success" aria-hidden="true" />
              <p className="flex-1 font-medium">{justSaved === "revision" ? t("post.revisionApplied") : t("post.publishedNow")}</p>
              <button type="button" onClick={() => setJustSaved(null)} className="text-xs text-muted-foreground hover:text-foreground">
                {t("post.dismiss")}
              </button>
            </div>
          )}
          <StatusBanner own={post.own} appealing={appeal.isPending} onAppeal={() => appeal.mutate({ type: "post", id: post._id })} />
        </header>

        <div className="flex gap-3 p-5 sm:gap-5 sm:p-7">
          {published && (
            <VoteControl
              score={post.counts.score}
              myVote={post.myVote}
              disabled={post.mine || !canVote}
              canDownvote={home.me.canDownvote}
              busy={vote.isPending && vote.variables?.id === post._id}
              onVote={(value) => castVote("post", post._id, value)}
            />
          )}
          <CommunityBody text={post.body} className="min-w-0 flex-1" />
        </div>

        <footer className="flex flex-wrap items-center gap-1 border-t bg-muted/30 px-3 py-2 sm:px-5">
          {published && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={post.following}
              disabled={follow.isPending}
              onClick={() => follow.mutate({ post: post._id, follow: !post.following })}
              className={cn(post.following && "text-primary")}
            >
              {post.following ? <IconBellFilled /> : <IconBell />}
              {post.following ? t("post.following") : t("post.follow")}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={copyLink}>
            {copied ? <IconCheck className="text-success" /> : <IconLink />}
            {copied ? t("post.copied") : t("post.copy")}
          </Button>
          <span className="flex-1" />
          {post.mine && post.own?.status !== "hidden" && (
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={`${COMMUNITY_ROUTE}/${post._id}/edit`} />}>
              <IconPencil />
              {t("post.edit")}
            </Button>
          )}
          {post.mine && (
            <Button variant="ghost" size="sm" onClick={destroy} className="hover:text-destructive">
              <IconTrash />
              {t("post.delete")}
            </Button>
          )}
          {!post.mine && published && (
            <Button variant="ghost" size="sm" onClick={() => setReport({ type: "post", id: post._id })}>
              <IconFlag />
              {t("post.report")}
            </Button>
          )}
        </footer>
      </article>

      {(accept.error || vote.error || follow.error) && (
        <p className="text-sm text-destructive">{(accept.error ?? vote.error ?? follow.error)?.message}</p>
      )}

      {published && (
        <section className="space-y-3" aria-label={t("answers.title")}>
          <h2 className="flex items-baseline gap-2 px-1 text-lg font-semibold">
            {t("answers.count", { count: post.counts.answers })}
          </h2>

          {answers.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-5 py-8 text-center text-sm text-muted-foreground">
              {post.kind === "question" ? t("answers.emptyQuestion") : t("answers.empty")}
            </p>
          ) : (
            <ul className="space-y-3">
              {answers.map((answer) => (
                <AnswerItem
                  key={answer._id}
                  answer={answer}
                  canAccept={post.mine && post.kind === "question" && canVote}
                  canWrite={canWrite}
                  canVote={canVote}
                  canDownvote={home.me.canDownvote}
                  locked={post.locked}
                  voting={vote.isPending && vote.variables?.id === answer._id}
                  accepting={accept.isPending}
                  onVote={(value) => castVote("answer", answer._id, value)}
                  onAccept={() => accept.mutate({ post: post._id, answer: answer.accepted ? null : answer._id })}
                  onReport={setReport}
                />
              ))}
            </ul>
          )}

          {hasMore && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                disabled={more.isPending}
                onClick={() => {
                  const page = (extra?.page ?? 1) + 1;
                  more.mutate(page, { onSuccess: (result) => setExtra((current) => ({ page, hasMore: result.hasMore, items: [...(current?.items ?? []), ...result.items] })) });
                }}
              >
                {t("answers.more")}
              </Button>
            </div>
          )}

          {acceptsAnswers && canWrite ? (
            <div className="rounded-2xl border bg-card p-4 sm:p-5">
              <h3 className="mb-3 font-semibold">{t("answers.yours")}</h3>
              {sent ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/[0.05] px-4 py-3 text-sm">
                  <IconCheck className="size-5 text-primary" aria-hidden="true" />
                  <p className="flex-1">{sent === "published" ? t("answers.sentPublished") : t("answers.sentPending")}</p>
                  <Button variant="ghost" size="sm" onClick={() => setSent(null)}>
                    {t("answers.another")}
                  </Button>
                </div>
              ) : (
                <TextComposer
                  value={draft}
                  onChange={setDraft}
                  min={COMMUNITY_LIMITS.answer.min}
                  max={COMMUNITY_LIMITS.answer.max}
                  placeholder={t("answers.placeholder")}
                  submitLabel={t("answers.submit")}
                  pending={saveAnswer.isPending}
                  error={saveAnswer.error?.message}
                  onSubmit={() =>
                    saveAnswer.mutate(
                      { post: post._id, body: draft },
                      {
                        onSuccess: (result) => {
                          setDraft("");
                          setSent(result.status);
                        },
                      },
                    )
                  }
                />
              )}
            </div>
          ) : post.locked ? (
            <p className="flex items-center justify-center gap-2 rounded-2xl border bg-muted/40 px-5 py-4 text-sm text-muted-foreground">
              <IconLock className="size-4" aria-hidden="true" />
              {t("answers.locked")}
            </p>
          ) : needsRenewal ? (
            <RenewNotice home={home} compact />
          ) : !canWrite ? (
            <p className="rounded-2xl border bg-muted/40 px-5 py-4 text-center text-sm text-muted-foreground">{banned ? t("answers.banned") : t("readOnly")}</p>
          ) : null}
        </section>
      )}

      <ReportDialog target={report} onClose={() => setReport(null)} />
    </div>
  );
}
