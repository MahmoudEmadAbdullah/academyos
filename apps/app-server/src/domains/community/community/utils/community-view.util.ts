import type { CommunityOwnState } from '../community.views';
import { CommunityReasonCode, CommunityStatus } from '@academyos/constants';

interface OwnSource {
  status: CommunityStatus;
  appealedAt?: Date | null;
  moderation?: { reasonCode?: CommunityReasonCode | null } | null;
  revision?: { state: 'pending' | 'review' | 'rejected'; title?: string | null; body: string; moderation?: { reasonCode?: CommunityReasonCode | null } | null } | null;
}

export function ownState(row: OwnSource, mine: boolean): CommunityOwnState | null {
  if (!mine) return null;
  const revision = row.revision ?? null;
  const rejected = row.status === 'rejected';
  return {
    status: row.status,
    reasonCode: rejected ? (row.moderation?.reasonCode ?? null) : null,
    canAppeal: !row.appealedAt && (rejected || revision?.state === 'rejected'),
    revision: revision
      ? {
          state: revision.state,
          reasonCode: revision.state === 'rejected' ? (revision.moderation?.reasonCode ?? null) : null,
          title: revision.title ?? null,
          body: revision.body,
        }
      : null,
  };
}
