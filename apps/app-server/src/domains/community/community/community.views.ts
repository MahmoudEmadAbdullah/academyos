import type { SupportedLocale } from 'src/shared/constants';
import type { PublicCommunityMember } from './services/present-community-members.service';
import {
  CommunityFeatureStatus,
  CommunityPostKind,
  CommunityReasonCode,
  CommunityStatus,
} from '@academyos/constants';

export interface CommunityTextView {
  ar: string;
  en: string;
}

export interface CommunityCategoryView {
  _id: string;
  key: string;
  name: CommunityTextView;
  description: CommunityTextView;
  kind: CommunityPostKind;
  staffOnly: boolean;
  openToInactive: boolean;
  posts: number;
}

export interface CommunityTagView {
  key: string;
  name: CommunityTextView;
}

export interface CommunityOwnState {
  status: CommunityStatus;
  reasonCode: CommunityReasonCode | null;
  canAppeal: boolean;
  revision: { state: 'pending' | 'review' | 'rejected'; reasonCode: CommunityReasonCode | null; title: string | null; body: string } | null;
}

export interface CommunityPostCardView {
  _id: string;
  kind: CommunityPostKind;
  title: string;
  excerpt: string;
  locale: SupportedLocale;
  category: { key: string; name: CommunityTextView } | null;
  tags: CommunityTagView[];
  author: PublicCommunityMember | null;
  counts: { answers: number; score: number; views: number; up: number; down: number; followers: number };
  solved: boolean;
  pinned: boolean;
  locked: boolean;
  featureStatus: CommunityFeatureStatus | null;
  createdAt: Date;
  lastActivityAt: Date;
  own: CommunityOwnState | null;
}

export interface CommunityCommentView {
  _id: string;
  body: string;
  author: PublicCommunityMember | null;
  mine: boolean;
  createdAt: Date;
  own: CommunityOwnState | null;
}

export interface CommunityAnswerView {
  _id: string;
  body: string;
  author: PublicCommunityMember | null;
  counts: { up: number; down: number; score: number; comments: number };
  accepted: boolean;
  official: boolean;
  mine: boolean;
  myVote: number;
  createdAt: Date;
  editedAt: Date | null;
  own: CommunityOwnState | null;
  comments: CommunityCommentView[];
}

export interface CommunityAnswersPageView {
  items: CommunityAnswerView[];
  hasMore: boolean;
}

export interface CommunityPostView extends CommunityPostCardView {
  body: string;
  editedAt: Date | null;
  mine: boolean;
  myVote: number;
  following: boolean;
  acceptedAnswer: string | null;
  answers: CommunityAnswersPageView;
}
