"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCircleCheck, IconCircleCheckFilled, IconFlag, IconMessageCircle, IconPencil, IconRosetteDiscountCheckFilled, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";

import {
  COMMUNITY_LIMITS,
  type CommunityAnswer,
  type CommunityTargetType,
  useAppealCommunityRejection,
  useDeleteCommunityContent,
  useSaveCommunityAnswer,
  useSaveCommunityComment,
} from "../_hooks/use-community";
import { CommunityAuthor } from "./community-author";
import { CommunityBody } from "./community-body";
import { StatusBanner } from "./status-banner";
import { TextComposer } from "./text-composer";
import { VoteControl } from "./vote-control";

export function AnswerItem({
  answer,
  canAccept,
  canWrite,
  canVote,
  canDownvote,
  locked,
  voting,
  accepting,
  onVote,
  onAccept,
  onReport,
}: {
  answer: CommunityAnswer;
  canAccept: boolean;
  canWrite: boolean;
  canVote: boolean;
  canDownvote: boolean;
  locked: boolean;
  voting: boolean;
  accepting: boolean;
  onVote: (value: number) => void;
  onAccept: () => void;
  onReport: (target: { type: CommunityTargetType; id: string }) => void;
}) {
  const t = useTranslations("community.answer");
  const confirm = useConfirm();
  const save = useSaveCommunityAnswer();
  const remove = useDeleteCommunityContent();
  const appeal = useAppealCommunityRejection();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(answer.body);
  const [commenting, setCommenting] = useState(false);

  const published = !answer.own || answer.own.status === "published";

  const destroy = async () => {
    const ok = await confirm({ title: t("deleteTitle"), description: t("deleteHint"), confirmLabel: t("delete"), destructive: true });
    if (ok) remove.mutate({ type: "answer", id: answer._id });
  };

  return (
    <li
      id={`answer-${answer._id}`}
      className={cn(
        "scroll-mt-24 rounded-2xl border bg-card",
        answer.accepted && "border-success/40 ring-1 ring-success/15",
        !published && "border-dashed",
      )}
    >
      {(answer.accepted || answer.official) && (
        <div className={cn("flex flex-wrap items-center gap-3 border-b px-5 py-2 text-xs font-semibold", answer.accepted ? "bg-success/[0.06] text-success" : "bg-primary/[0.05] text-primary")}>
          {answer.accepted && (
            <span className="inline-flex items-center gap-1.5">
              <IconCircleCheckFilled className="size-4" aria-hidden="true" />
              {t("accepted")}
            </span>
          )}
          {answer.official && (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <IconRosetteDiscountCheckFilled className="size-4" aria-hidden="true" />
              {t("official")}
            </span>
          )}
        </div>
      )}

      <div className="flex gap-3 p-4 sm:gap-4 sm:p-5">
        {published && <VoteControl score={answer.counts.score} myVote={answer.myVote} disabled={answer.mine || !canVote} canDownvote={canDownvote} busy={voting} onVote={onVote} />}

        <div className="min-w-0 flex-1 space-y-3">
          <StatusBanner own={answer.own} compact={false} appealing={appeal.isPending} onAppeal={() => appeal.mutate({ type: "answer", id: answer._id })} />

          {editing ? (
            <TextComposer
              value={draft}
              onChange={setDraft}
              min={COMMUNITY_LIMITS.answer.min}
              max={COMMUNITY_LIMITS.answer.max}
              placeholder={t("placeholder")}
              submitLabel={t("saveEdit")}
              pending={save.isPending}
              error={save.error?.message}
              autoFocus
              onCancel={() => {
                setEditing(false);
                setDraft(answer.body);
              }}
              onSubmit={() => save.mutate({ id: answer._id, body: draft }, { onSuccess: () => setEditing(false) })}
            />
          ) : (
            <CommunityBody text={answer.body} />
          )}

          <div className="flex flex-wrap items-center gap-x-1 gap-y-2 pt-1">
            <CommunityAuthor member={answer.author} at={answer.createdAt} className="me-auto" />
            {answer.editedAt && <span className="text-xs text-muted-foreground">{t("edited")}</span>}
            {canAccept && !answer.mine && published && (
              <Button variant={answer.accepted ? "secondary" : "ghost"} size="sm" disabled={accepting} onClick={onAccept} className={cn(!answer.accepted && "text-success hover:bg-success/10 hover:text-success")}>
                {answer.accepted ? <IconCircleCheckFilled /> : <IconCircleCheck />}
                {answer.accepted ? t("unaccept") : t("accept")}
              </Button>
            )}
            {published && canWrite && !locked && (
              <Button variant="ghost" size="sm" onClick={() => setCommenting((open) => !open)}>
                <IconMessageCircle />
                {t("comment")}
              </Button>
            )}
            {answer.mine && answer.own?.status !== "hidden" && !editing && (
              <Button variant="ghost" size="icon-sm" aria-label={t("edit")} title={t("edit")} onClick={() => setEditing(true)}>
                <IconPencil />
              </Button>
            )}
            {answer.mine && (
              <Button variant="ghost" size="icon-sm" aria-label={t("delete")} title={t("delete")} onClick={destroy} className="hover:text-destructive">
                <IconTrash />
              </Button>
            )}
            {!answer.mine && published && (
              <Button variant="ghost" size="icon-sm" aria-label={t("report")} title={t("report")} onClick={() => onReport({ type: "answer", id: answer._id })}>
                <IconFlag />
              </Button>
            )}
          </div>

          {(answer.comments.length > 0 || commenting) && (
            <CommentThread answer={answer} open={commenting} onClose={() => setCommenting(false)} onReport={onReport} />
          )}
        </div>
      </div>
    </li>
  );
}

function CommentThread({
  answer,
  open,
  onClose,
  onReport,
}: {
  answer: CommunityAnswer;
  open: boolean;
  onClose: () => void;
  onReport: (target: { type: CommunityTargetType; id: string }) => void;
}) {
  const t = useTranslations("community.answer");
  const save = useSaveCommunityComment();
  const remove = useDeleteCommunityContent();
  const [draft, setDraft] = useState("");

  return (
    <div className="space-y-3 border-s-2 border-border ps-4">
      {answer.comments.length > 0 && (
        <ul className="space-y-3">
          {answer.comments.map((comment) => (
            <li key={comment._id} className="group/comment space-y-1.5">
              <StatusBanner own={comment.own} compact />
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground/85" dir="auto">
                {comment.body}
              </p>
              <div className="flex items-center gap-2">
                <CommunityAuthor member={comment.author} size="sm" />
                {comment.mine ? (
                  <button type="button" onClick={() => remove.mutate({ type: "comment", id: comment._id })} className="text-xs text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover/comment:opacity-100 focus-visible:opacity-100">
                    {t("delete")}
                  </button>
                ) : (
                  <button type="button" onClick={() => onReport({ type: "comment", id: comment._id })} className="text-xs text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/comment:opacity-100 focus-visible:opacity-100">
                    {t("report")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <TextComposer
          value={draft}
          onChange={setDraft}
          compact
          autoFocus
          min={COMMUNITY_LIMITS.comment.min}
          max={COMMUNITY_LIMITS.comment.max}
          placeholder={t("commentPlaceholder")}
          submitLabel={t("commentSubmit")}
          pending={save.isPending}
          error={save.error?.message}
          onCancel={onClose}
          onSubmit={() =>
            save.mutate(
              { answer: answer._id, body: draft },
              {
                onSuccess: () => {
                  setDraft("");
                  onClose();
                },
              },
            )
          }
        />
      )}
    </div>
  );
}
