"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { LocalizedText } from "@academyos/frontend-shared/lib/utils/localized-text";

import ACCEPT_COMMUNITY_ANSWER from "../_graphql/mutations/accept-community-answer";
import APPEAL_COMMUNITY_REJECTION from "../_graphql/mutations/appeal-community-rejection";
import DELETE_COMMUNITY_CONTENT from "../_graphql/mutations/delete-community-content";
import FOLLOW_COMMUNITY_POST from "../_graphql/mutations/follow-community-post";
import REPORT_COMMUNITY_CONTENT from "../_graphql/mutations/report-community-content";
import SAVE_COMMUNITY_ANSWER from "../_graphql/mutations/save-community-answer";
import SAVE_COMMUNITY_COMMENT from "../_graphql/mutations/save-community-comment";
import SAVE_COMMUNITY_POST from "../_graphql/mutations/save-community-post";
import SAVE_COMMUNITY_PROFILE from "../_graphql/mutations/save-community-profile";
import VOTE_COMMUNITY from "../_graphql/mutations/vote-community";
import FOLLOW_COMMUNITY_MEMBER from "../_graphql/mutations/follow-community-member";
import COMMUNITY_FOLLOWS from "../_graphql/queries/community-follows";
import COMMUNITY_MEMBER_ANSWERS from "../_graphql/queries/community-member-answers";
import COMMUNITY_PROFILE from "../_graphql/queries/community-profile";
import COMMUNITY_TOP_MEMBERS from "../_graphql/queries/community-top-members";
import COMMUNITY_ANSWERS from "../_graphql/queries/community-answers";
import COMMUNITY_HOME from "../_graphql/queries/community-home";
import COMMUNITY_POST from "../_graphql/queries/community-post";
import COMMUNITY_POSTS from "../_graphql/queries/community-posts";
import MY_COMMUNITY_ANSWERS from "../_graphql/queries/my-community-answers";
import MY_COMMUNITY_POSTS from "../_graphql/queries/my-community-posts";
import SIMILAR_COMMUNITY_POSTS from "../_graphql/queries/similar-community-posts";
import type {
  CommunityPostKind,
  CommunitySort,
  CommunityStatus,
  CommunityTargetType,
} from "@academyos/constants";
import { COMMUNITY_LINK_KINDS, COMMUNITY_REPORT_REASONS } from "@academyos/constants";

export { COMMUNITY_LIMITS, COMMUNITY_PROFILE_LIMITS } from "@academyos/constants";

export { COMMUNITY_LINK_KINDS, COMMUNITY_REPORT_REASONS };

export const COMMUNITY_SORTS = ["active", "newest", "unanswered", "top"] as const satisfies readonly CommunitySort[];
export type { CommunitySort };

export type CommunityReportReason = (typeof COMMUNITY_REPORT_REASONS)[number];

export type CommunityKind = CommunityPostKind;
export type { CommunityStatus };
export type { CommunityTargetType };

export type CommunityMember = {
  _id: string;
  name: string;
  avatarUrl: string | null;
  staff: boolean;
  platform: { name: string; url: string } | null;
  headline: string | null;
  stats: { posts: number; answers: number; accepted: number };
  counts: { followers: number; following: number };
};

export type CommunityLinkKind = (typeof COMMUNITY_LINK_KINDS)[number];

export type CommunityLink = { kind: CommunityLinkKind; url: string };

export type CommunityProfile = {
  bio: string | null;
  joinedAt: string | null;
  mine: boolean;
  following: boolean;
  followsMe: boolean;
  reputation: number;
  links: CommunityLink[];
  member: CommunityMember;
  topCategories: { key: string; posts: number; name: LocalizedText }[];
  pending: { state: "pending" | "review" | "rejected"; reasonCode: string | null; headline: string | null; bio: string | null; links: CommunityLink[] } | null;
};

export type CommunityMemberAnswer = {
  _id: string;
  excerpt: string;
  accepted: boolean;
  official: boolean;
  score: number;
  createdAt: string;
  post: { _id: string; title: string };
};

export type CommunityOwnState = {
  status: CommunityStatus;
  reasonCode: string | null;
  canAppeal: boolean;
  revision: { state: "pending" | "review" | "rejected"; reasonCode: string | null; title: string | null; body: string } | null;
};

export type CommunityCard = {
  _id: string;
  kind: CommunityKind;
  title: string;
  excerpt: string;
  locale: string;
  solved: boolean;
  pinned: boolean;
  locked: boolean;
  featureStatus: string | null;
  createdAt: string;
  lastActivityAt: string;
  category: { key: string; name: LocalizedText } | null;
  tags: { key: string; name: LocalizedText }[];
  author: CommunityMember | null;
  counts: { answers: number; score: number; views: number; up: number; down: number; followers: number };
  own: CommunityOwnState | null;
};

export type CommunityComment = {
  _id: string;
  body: string;
  mine: boolean;
  createdAt: string;
  author: CommunityMember | null;
  own: CommunityOwnState | null;
};

export type CommunityAnswer = {
  _id: string;
  body: string;
  accepted: boolean;
  official: boolean;
  mine: boolean;
  myVote: number;
  createdAt: string;
  editedAt: string | null;
  author: CommunityMember | null;
  counts: { up: number; down: number; score: number; comments: number };
  own: CommunityOwnState | null;
  comments: CommunityComment[];
};

export type CommunityAnswersPage = { hasMore: boolean; items: CommunityAnswer[] };

export type CommunityPost = CommunityCard & {
  body: string;
  editedAt: string | null;
  mine: boolean;
  myVote: number;
  following: boolean;
  acceptedAnswer: string | null;
  answers: CommunityAnswersPage;
};

export type CommunityCategory = {
  _id: string;
  key: string;
  kind: CommunityKind;
  staffOnly: boolean;
  openToInactive: boolean;
  posts: number;
  name: LocalizedText;
  description: LocalizedText;
};

export type CommunityHome = {
  access: "read" | "write";
  staff: boolean;
  subscriptionActive: boolean;
  me: {
    displayName: string | null;
    showcasePlatform: string | null;
    canDownvote: boolean;
    bannedUntil: string | null;
    bannedPermanently: boolean;
    platforms: { _id: string; name: string; subdomain: string }[];
    member: CommunityMember | null;
  };
  categories: CommunityCategory[];
  tags: { key: string; name: LocalizedText }[];
  pinned: CommunityCard[];
  stats: { posts: number; solved: number; members: number };
};

export type CommunityFilter = { category: string | null; tag: string | null; sort: CommunitySort; search: string; author?: string | null; following?: boolean };

export type CommunityMyAnswer = {
  _id: string;
  excerpt: string;
  accepted: boolean;
  score: number;
  createdAt: string;
  post: { _id: string; title: string } | null;
  own: CommunityOwnState;
};

const ROOT = ["community"] as const;

export function useCommunityHome() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...ROOT, "home"],
    staleTime: 60_000,
    retry: false,
    queryFn: () => fetchQuery<{ communityHome: { home: CommunityHome } }>({ query: COMMUNITY_HOME }).then((data) => data.communityHome.home),
  });
}

export function useCommunityPosts(filter: CommunityFilter, enabled = true) {
  const fetchQuery = useFetch();
  return useInfiniteQuery({
    queryKey: [...ROOT, "posts", filter],
    enabled,
    initialPageParam: 1,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ communityPosts: { total: number; hasMore: boolean; items: CommunityCard[] } }>({
        query: COMMUNITY_POSTS,
        variables: {
          input: {
            category: filter.category || undefined,
            tag: filter.tag || undefined,
            sort: filter.sort,
            search: filter.search.trim() || undefined,
            author: filter.author || undefined,
            following: filter.following || undefined,
            page: pageParam,
          },
        },
      }).then((data) => data.communityPosts),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

const waiting = (own: CommunityOwnState | null) => own?.status === "pending" || own?.revision?.state === "pending";

export function useCommunityPost(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...ROOT, "post", id],
    retry: false,
    refetchInterval: (query) => {
      const post = query.state.data as CommunityPost | undefined;
      if (!post) return false;
      return waiting(post.own) || post.answers.items.some((answer) => waiting(answer.own) || answer.comments.some((comment) => waiting(comment.own))) ? 4000 : false;
    },
    queryFn: () => fetchQuery<{ communityPost: { post: CommunityPost } }>({ query: COMMUNITY_POST, variables: { id } }).then((data) => data.communityPost.post),
  });
}

export function useMoreCommunityAnswers(post: string) {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (page: number) =>
      fetchQuery<{ communityAnswers: { answers: CommunityAnswersPage } }>({ query: COMMUNITY_ANSWERS, variables: { post, page } }).then(
        (data) => data.communityAnswers.answers,
      ),
  });
}

export function useMyCommunityPosts(enabled: boolean) {
  const fetchQuery = useFetch();
  return useInfiniteQuery({
    queryKey: [...ROOT, "mine", "posts"],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ myCommunityPosts: { total: number; hasMore: boolean; items: CommunityCard[] } }>({ query: MY_COMMUNITY_POSTS, variables: { page: pageParam } }).then(
        (data) => data.myCommunityPosts,
      ),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

export function useMyCommunityAnswers(enabled: boolean) {
  const fetchQuery = useFetch();
  return useInfiniteQuery({
    queryKey: [...ROOT, "mine", "answers"],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ myCommunityAnswers: { total: number; hasMore: boolean; items: CommunityMyAnswer[] } }>({
        query: MY_COMMUNITY_ANSWERS,
        variables: { page: pageParam },
      }).then((data) => data.myCommunityAnswers),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

export function useSimilarCommunityPosts(text: string) {
  const fetchQuery = useFetch();
  const trimmed = text.trim();
  return useQuery({
    queryKey: [...ROOT, "similar", trimmed],
    enabled: trimmed.length >= 8,
    staleTime: 60_000,
    queryFn: () =>
      fetchQuery<{ similarCommunityPosts: { items: { _id: string; title: string; answers: number; solved: boolean }[] } }>({
        query: SIMILAR_COMMUNITY_POSTS,
        variables: { text: trimmed },
      }).then((data) => data.similarCommunityPosts.items),
  });
}

function useCommunityMutation<V, R>(run: (fetchQuery: ReturnType<typeof useFetch>, variables: V) => Promise<R>) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: V) => run(fetchQuery, variables),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROOT }),
  });
}

type Saved = { _id: string; status: CommunityStatus; revisionState: string | null };

export const useSaveCommunityPost = () =>
  useCommunityMutation((fetchQuery, input: { id?: string; category: string; title: string; body: string; tags: string[] }) =>
    fetchQuery<{ saveCommunityPost: Saved }>({ query: SAVE_COMMUNITY_POST, variables: { input } }).then((data) => data.saveCommunityPost),
  );

export const useSaveCommunityAnswer = () =>
  useCommunityMutation((fetchQuery, input: { id?: string; post?: string; body: string }) =>
    fetchQuery<{ saveCommunityAnswer: Saved }>({ query: SAVE_COMMUNITY_ANSWER, variables: { input } }).then((data) => data.saveCommunityAnswer),
  );

export const useSaveCommunityComment = () =>
  useCommunityMutation((fetchQuery, input: { answer: string; body: string }) =>
    fetchQuery<{ saveCommunityComment: Saved }>({ query: SAVE_COMMUNITY_COMMENT, variables: { input } }).then((data) => data.saveCommunityComment),
  );

export const useDeleteCommunityContent = () =>
  useCommunityMutation((fetchQuery, input: { type: CommunityTargetType; id: string }) => fetchQuery({ query: DELETE_COMMUNITY_CONTENT, variables: { input } }));

export const useAppealCommunityRejection = () =>
  useCommunityMutation((fetchQuery, input: { type: CommunityTargetType; id: string }) => fetchQuery({ query: APPEAL_COMMUNITY_REJECTION, variables: { input } }));

export const useReportCommunityContent = () =>
  useCommunityMutation((fetchQuery, input: { type: CommunityTargetType; id: string; reason: CommunityReportReason; note?: string }) =>
    fetchQuery({ query: REPORT_COMMUNITY_CONTENT, variables: { input } }),
  );

export const useAcceptCommunityAnswer = () =>
  useCommunityMutation((fetchQuery, { post, answer }: { post: string; answer: string | null }) =>
    fetchQuery({ query: ACCEPT_COMMUNITY_ANSWER, variables: { post, answer } }),
  );

export const useFollowCommunityPost = () =>
  useCommunityMutation((fetchQuery, { post, follow }: { post: string; follow: boolean }) =>
    fetchQuery({ query: FOLLOW_COMMUNITY_POST, variables: { post, follow } }),
  );

export const useSaveCommunityProfile = () =>
  useCommunityMutation((fetchQuery, input: { displayName?: string; showcasePlatform?: string; headline?: string; bio?: string; links?: CommunityLink[] }) =>
    fetchQuery({ query: SAVE_COMMUNITY_PROFILE, variables: { input } }),
  );

export function useVoteCommunity(postId: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { type: "post" | "answer"; id: string; value: number }) =>
      fetchQuery<{ voteCommunity: { up: number; down: number; score: number; myVote: number } }>({ query: VOTE_COMMUNITY, variables: { input } }).then(
        (data) => ({ ...data.voteCommunity, input }),
      ),
    onSuccess: ({ input, ...counts }) => {
      queryClient.setQueryData<CommunityPost>([...ROOT, "post", postId], (post) => {
        if (!post) return post;
        if (input.type === "post") return { ...post, myVote: counts.myVote, counts: { ...post.counts, score: counts.score, up: counts.up, down: counts.down } };
        return {
          ...post,
          answers: {
            ...post.answers,
            items: post.answers.items.map((answer) =>
              answer._id === input.id ? { ...answer, myVote: counts.myVote, counts: { ...answer.counts, score: counts.score, up: counts.up, down: counts.down } } : answer,
            ),
          },
        };
      });
    },
  });
}

export function useCommunityProfile(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...ROOT, "profile", id],
    retry: false,
    refetchInterval: (query) => ((query.state.data as CommunityProfile | undefined)?.pending?.state === "pending" ? 4000 : false),
    queryFn: () => fetchQuery<{ communityProfile: { profile: CommunityProfile } }>({ query: COMMUNITY_PROFILE, variables: { id } }).then((data) => data.communityProfile.profile),
  });
}

export function useCommunityFollows(member: string, kind: "followers" | "following", enabled: boolean) {
  const fetchQuery = useFetch();
  return useInfiniteQuery({
    queryKey: [...ROOT, "follows", member, kind],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ communityFollows: { hasMore: boolean; items: { following: boolean; mine: boolean; member: CommunityMember }[] } }>({
        query: COMMUNITY_FOLLOWS,
        variables: { member, kind, page: pageParam },
      }).then((data) => data.communityFollows),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

export function useCommunityMemberAnswers(member: string, enabled: boolean) {
  const fetchQuery = useFetch();
  return useInfiniteQuery({
    queryKey: [...ROOT, "member-answers", member],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ communityMemberAnswers: { hasMore: boolean; items: CommunityMemberAnswer[] } }>({
        query: COMMUNITY_MEMBER_ANSWERS,
        variables: { member, page: pageParam },
      }).then((data) => data.communityMemberAnswers),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

export function useCommunityTopMembers() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...ROOT, "top-members"],
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ communityTopMembers: { items: { points: number; following: boolean; member: CommunityMember }[] } }>({ query: COMMUNITY_TOP_MEMBERS }).then(
        (data) => data.communityTopMembers.items,
      ),
  });
}

export const useFollowCommunityMember = () =>
  useCommunityMutation((fetchQuery, { member, follow }: { member: string; follow: boolean }) =>
    fetchQuery<{ followCommunityMember: { following: boolean; followers: number } }>({ query: FOLLOW_COMMUNITY_MEMBER, variables: { member, follow } }).then(
      (data) => data.followCommunityMember,
    ),
  );

export const canInteract = (home: CommunityHome) =>
  home.access === "write" && !home.me.bannedPermanently && !home.me.bannedUntil && (home.subscriptionActive || home.staff);

export const canPostIn = (home: CommunityHome, categoryKey: string | null | undefined) =>
  canInteract(home) ||
  (home.access === "write" && !home.me.bannedPermanently && !home.me.bannedUntil && Boolean(home.categories.find((row) => row.key === categoryKey)?.openToInactive));
