"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import {
  COMMUNITY_BAN_DURATIONS as BAN_DURATIONS,
  COMMUNITY_POST_KINDS as POST_KINDS,
  COMMUNITY_QUEUE_BUCKETS as QUEUE_BUCKETS,
  COMMUNITY_REASON_CODES as REASON_CODES,
  COMMUNITY_STATUSES as STATUSES,
  COMMUNITY_TARGET_TYPES as TARGET_TYPES,
} from "@academyos/constants";

export { BAN_DURATIONS, POST_KINDS, QUEUE_BUCKETS, REASON_CODES, STATUSES, TARGET_TYPES };

export { COMMUNITY_FEATURE_STATUSES as FEATURE_STATUSES } from "@academyos/constants";

export type TargetType = (typeof TARGET_TYPES)[number];
export type ContentStatus = (typeof STATUSES)[number];
export type ReasonCode = (typeof REASON_CODES)[number];
export type QueueBucket = (typeof QUEUE_BUCKETS)[number];
export type BanDuration = (typeof BAN_DURATIONS)[number];
export type PostKind = (typeof POST_KINDS)[number];

export const STATUS_BADGE: Record<ContentStatus, "default" | "warning" | "success" | "muted" | "destructive"> = {
  pending: "warning",
  published: "success",
  review: "warning",
  rejected: "destructive",
  hidden: "muted",
  removed: "muted",
};

export type Text = { ar: string; en: string };

export type Author = {
  memberId: string;
  userId: string;
  name: string;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  staff: boolean;
  banned: boolean;
  stats: { posts: number; answers: number; accepted: number };
};

export type QueueItem = {
  type: TargetType | "profile";
  _id: string;
  post: { _id: string; title: string } | null;
  title: string | null;
  body: string;
  revision: { title: string | null; body: string; state: string } | null;
  status: ContentStatus;
  reason: "reported" | "auto_hidden" | "appeal" | "revision" | "profile" | "ai_unsure" | "stuck";
  author: Author | null;
  moderation: { by: string | null; verdict: string | null; reasonCode: string | null; score: number | null; note: string | null; at: string | null };
  reports: { open: number; reasons: { reason: string; count: number }[]; notes: string[] };
  createdAt: string;
};

export type ContentItem = {
  type: TargetType;
  _id: string;
  post: { _id: string; title: string } | null;
  title: string | null;
  excerpt: string;
  status: ContentStatus;
  author: Author | null;
  pinned: boolean;
  locked: boolean;
  official: boolean;
  featureStatus: string | null;
  score: number;
  answers: number;
  openReports: number;
  moderation: { by: string | null; verdict: string | null; reasonCode: string | null; score: number | null };
  createdAt: string;
};

export type Member = {
  author: Author;
  ban: { until: string | null; permanent: boolean; reason: string; auto: boolean; at: string } | null;
  strikes: number;
  joinedAt: string | null;
};

export type Category = { _id: string; key: string; name: Text; description: Text; kind: PostKind; staffOnly: boolean; openToInactive: boolean; order: number; hidden: boolean; posts: number };
export type Tag = { _id: string; key: string; name: Text; order: number; hidden: boolean; posts: number };

export type LogEntry = {
  _id: string;
  targetType: string;
  target: string;
  action: string;
  by: string;
  admin: { _id: string; name: string } | null;
  reasonCode: string | null;
  note: string | null;
  createdAt: string;
};

export type Overview = {
  windowDays: number;
  members: number;
  activeMembers: number;
  posts: number;
  answers: number;
  questions: number;
  solved: number;
  answeredWithin24h: number;
  medianFirstAnswerHours: number | null;
  ai: { decided: number; review: number; overturned: number };
  topCategories: { key: string; name: Text; posts: number }[];
  internalMembers: number;
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

const AUTHOR = `memberId userId name displayName email phone staff banned stats { posts answers accepted }`;

const OVERVIEW = `
  query CommunityOverview($includeInternal: Boolean) {
    communityOverview(includeInternal: $includeInternal) {
      overview {
        windowDays members activeMembers posts answers questions solved answeredWithin24h medianFirstAnswerHours internalMembers
        ai { decided review overturned }
        topCategories { key posts name { ar en } }
      }
    }
  }
`;
const QUEUE = `
  query CommunityQueue($input: AdminCommunityQueueInput) {
    communityQueue(input: $input) {
      counts { all reported review stuck }
      pagination { page limit totalItems totalPages hasNext hasPrev }
      items {
        type _id title body status reason createdAt
        post { _id title }
        revision { title body state }
        author { ${AUTHOR} }
        moderation { by verdict reasonCode score note at }
        reports { open notes reasons { reason count } }
      }
    }
  }
`;
const CONTENT = `
  query CommunityContent($input: AdminCommunityContentInput!) {
    communityContent(input: $input) {
      counts { all pending published review rejected hidden removed }
      pagination { page limit totalItems totalPages hasNext hasPrev }
      items {
        type _id title excerpt status pinned locked official featureStatus score answers openReports createdAt
        post { _id title }
        author { ${AUTHOR} }
        moderation { by verdict reasonCode score }
      }
    }
  }
`;
const MEMBERS = `
  query CommunityMembers($identifier: String) {
    communityMembers(identifier: $identifier) {
      members { strikes joinedAt author { ${AUTHOR} } ban { until permanent reason auto at } }
    }
  }
`;
const TAXONOMY = `
  query CommunityTaxonomy {
    communityTaxonomy {
      categories { _id key kind staffOnly openToInactive order hidden posts name { ar en } description { ar en } }
      tags { _id key order hidden posts name { ar en } }
    }
  }
`;
const LOG = `
  query CommunityLog($target: ID, $member: ID) {
    communityLog(target: $target, member: $member) {
      entries { _id targetType target action by reasonCode note createdAt admin { _id name } }
    }
  }
`;
const MODERATE = `mutation ModerateCommunityContent($input: AdminModerateCommunityInput!) { moderateCommunityContent(input: $input) { success message } }`;
const UPDATE_POST = `mutation UpdateCommunityPost($input: AdminUpdateCommunityPostInput!) { updateCommunityPost(input: $input) { success message } }`;
const OFFICIAL = `mutation SetCommunityAnswerOfficial($id: ID!, $official: Boolean!) { setCommunityAnswerOfficial(id: $id, official: $official) { success message } }`;
const BAN = `mutation BanCommunityMember($input: AdminBanCommunityMemberInput!) { banCommunityMember(input: $input) { success message } }`;
const UNBAN = `mutation UnbanCommunityMember($member: ID!) { unbanCommunityMember(member: $member) { success message } }`;
const SAVE_CATEGORY = `mutation SaveCommunityCategory($input: AdminSaveCommunityCategoryInput!) { saveCommunityCategory(input: $input) { success message } }`;
const SAVE_TAG = `mutation SaveCommunityTag($input: AdminSaveCommunityTagInput!) { saveCommunityTag(input: $input) { success message } }`;
const MERGE_TAG = `mutation MergeCommunityTag($from: String!, $into: String!) { mergeCommunityTag(from: $from, into: $into) { success message } }`;

export function useCommunityOverview(includeInternal: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "overview", includeInternal],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ communityOverview: { overview: Overview } }>({ query: OVERVIEW, variables: { includeInternal } }).then((data) => data.communityOverview.overview),
  });
}

export function useCommunityQueue(bucket: QueueBucket, type: TargetType | null, page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "queue", bucket, type, page],
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    queryFn: () =>
      fetchQuery<{ communityQueue: { items: QueueItem[]; counts: Record<QueueBucket, number>; pagination: Pagination } }>({
        query: QUEUE,
        variables: { input: { bucket, type: type ?? undefined, page } },
      }).then((data) => data.communityQueue),
  });
}

export function useCommunityContent(filter: { type: TargetType; status: ContentStatus | null; category: string | null; search: string; page: number }) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "content", filter],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ communityContent: { items: ContentItem[]; counts: Record<"all" | ContentStatus, number>; pagination: Pagination } }>({
        query: CONTENT,
        variables: {
          input: { type: filter.type, status: filter.status ?? undefined, category: filter.category ?? undefined, search: filter.search || undefined, page: filter.page },
        },
      }).then((data) => data.communityContent),
  });
}

export function useCommunityMembers(identifier: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "members", identifier],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ communityMembers: { members: Member[] } }>({ query: MEMBERS, variables: { identifier: identifier || undefined } }).then((data) => data.communityMembers.members),
  });
}

export function useCommunityTaxonomy() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "taxonomy"],
    queryFn: () => fetchQuery<{ communityTaxonomy: { categories: Category[]; tags: Tag[] } }>({ query: TAXONOMY }).then((data) => data.communityTaxonomy),
  });
}

export function useCommunityLog(input: { target?: string; member?: string } | null) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["community", "log", input],
    enabled: Boolean(input),
    queryFn: () =>
      fetchQuery<{ communityLog: { entries: LogEntry[] } }>({ query: LOG, variables: { target: input?.target, member: input?.member } }).then((data) => data.communityLog.entries),
  });
}

export function useCommunityActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["community"] });
  return {
    moderate: useMutation({
      mutationFn: (input: { type: TargetType | "profile"; id: string; action: "approve" | "reject" | "hide" | "restore"; reasonCode?: ReasonCode; note?: string; revision?: boolean }) =>
        fetchQuery({ query: MODERATE, variables: { input } }),
      onSuccess,
    }),
    updatePost: useMutation({
      mutationFn: (input: { id: string; pinned?: boolean; locked?: boolean; category?: string; featureStatus?: string }) => fetchQuery({ query: UPDATE_POST, variables: { input } }),
      onSuccess,
    }),
    official: useMutation({
      mutationFn: ({ id, official }: { id: string; official: boolean }) => fetchQuery({ query: OFFICIAL, variables: { id, official } }),
      onSuccess,
    }),
    ban: useMutation({
      mutationFn: (input: { member: string; duration: BanDuration; reason: string }) => fetchQuery({ query: BAN, variables: { input } }),
      onSuccess,
    }),
    unban: useMutation({ mutationFn: (member: string) => fetchQuery({ query: UNBAN, variables: { member } }), onSuccess }),
    saveCategory: useMutation({
      mutationFn: (input: { id?: string; key?: string; name: Text; description: Text; kind: PostKind; staffOnly: boolean; openToInactive: boolean; order: number; hidden: boolean }) =>
        fetchQuery({ query: SAVE_CATEGORY, variables: { input } }),
      onSuccess,
    }),
    saveTag: useMutation({
      mutationFn: (input: { id?: string; key?: string; name: Text; order: number; hidden: boolean }) => fetchQuery({ query: SAVE_TAG, variables: { input } }),
      onSuccess,
    }),
    mergeTag: useMutation({ mutationFn: ({ from, into }: { from: string; into: string }) => fetchQuery({ query: MERGE_TAG, variables: { from, into } }), onSuccess }),
  };
}
