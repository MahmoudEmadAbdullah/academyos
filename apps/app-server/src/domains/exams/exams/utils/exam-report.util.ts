import { EXAM_FOLLOW_UP_BELOW, EXAM_FOLLOW_UP_DROP } from 'src/shared/constants';
import { ExamFollowUpReason } from '@academyos/enums';

export interface TagStat {
  tag: string;
  questions: number;
  graded: number;
  successRate: number | null;
}

export function tagStats(
  rows: Array<{
    source: string;
    tags: string[];
    score: number;
    graded: number;
    sum: number;
  }>,
): TagStat[] {
  const byTag = new Map<
    string,
    { sources: Set<string>; graded: number; sum: number; full: number }
  >();
  for (const row of rows) {
    for (const tag of new Set(
      row.tags.map((item) => item.trim()).filter(Boolean),
    )) {
      const stat = byTag.get(tag) ?? {
        sources: new Set(),
        graded: 0,
        sum: 0,
        full: 0,
      };
      stat.sources.add(row.source);
      stat.graded += row.graded;
      stat.sum += row.sum;
      stat.full += row.graded * row.score;
      byTag.set(tag, stat);
    }
  }
  return [...byTag.entries()]
    .map(([tag, stat]) => ({
      tag,
      questions: stat.sources.size,
      graded: stat.graded,
      successRate: stat.full ? stat.sum / stat.full : null,
    }))
    .sort(
      (a, b) =>
        (a.successRate ?? 2) - (b.successRate ?? 2) ||
        a.tag.localeCompare(b.tag),
    );
}

export interface FollowUp {
  platformAccount: string;
  ratio: number;
  previous: number | null;
  reasons: ExamFollowUpReason[];
}

export function followUpOf(
  rows: Array<{
    platformAccount: string;
    ratio: number;
    previous: number | null;
  }>,
): FollowUp[] {
  return rows
    .map((row) => {
      const reasons: ExamFollowUpReason[] = [];
      if (row.ratio < EXAM_FOLLOW_UP_BELOW)
        reasons.push(ExamFollowUpReason.LOW);
      if (
        row.previous !== null &&
        row.previous - row.ratio >= EXAM_FOLLOW_UP_DROP
      )
        reasons.push(ExamFollowUpReason.DROPPED);
      return { ...row, reasons };
    })
    .filter((row) => row.reasons.length)
    .sort((a, b) => a.ratio - b.ratio);
}
