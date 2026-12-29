"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { NavCounts } from "@/lib/constants/navigation.constant";

const NEW_CONTACT_MESSAGES = `
  query NewContactMessages {
    contactMessages(input: { status: "new", limit: 1 }) { counts { new } }
  }
`;

const COMMUNITY_QUEUE_COUNT = `
  query CommunityQueueCount {
    communityQueue(input: { page: 1 }) { counts { all } }
  }
`;

const AFFILIATE_COUNTS = `
  query AffiliateNavCounts {
    affiliatePayoutsQueue(input: { status: "requested", limit: 1 }) { counts { requested } }
    affiliateReviews(input: { limit: 1 }) { pagination { totalItems } }
  }
`;

const CRM_OVERDUE = `
  query CrmOverdueCount {
    crmContacts(input: { view: "overdue", limit: 1 }) { data { counts { overdue } } }
  }
`;

const PENDING_TOP_UPS = `
  query PendingTopUps {
    topUpRequests(status: AWAITING_REVIEW, limit: 1) { total }
  }
`;

export function useNavCounts(): NavCounts {
  const fetchQuery = useFetch();
  const { can } = useAdmin();

  const pending = useQuery({
    queryKey: ["top-ups", "pending-count"],
    enabled: can("BILLING_READ"),
    refetchInterval: 60_000,
    queryFn: () => fetchQuery<{ topUpRequests: { total: number } }>({ query: PENDING_TOP_UPS }).then((data) => data.topUpRequests.total),
  });

  const contact = useQuery({
    queryKey: ["support", "new-count"],
    enabled: can("SUPPORT_READ"),
    refetchInterval: 60_000,
    queryFn: () => fetchQuery<{ contactMessages: { counts: { new: number } } }>({ query: NEW_CONTACT_MESSAGES }).then((data) => data.contactMessages.counts.new),
  });

  const community = useQuery({
    queryKey: ["community", "queue-count"],
    enabled: can("COMMUNITY_READ"),
    refetchInterval: 60_000,
    queryFn: () => fetchQuery<{ communityQueue: { counts: { all: number } } }>({ query: COMMUNITY_QUEUE_COUNT }).then((data) => data.communityQueue.counts.all),
  });

  const affiliates = useQuery({
    queryKey: ["affiliates", "nav-counts"],
    enabled: can("AFFILIATES_READ"),
    refetchInterval: 60_000,
    queryFn: () =>
      fetchQuery<{ affiliatePayoutsQueue: { counts: { requested: number } }; affiliateReviews: { pagination: { totalItems: number } } }>({
        query: AFFILIATE_COUNTS,
      }).then((data) => ({ payouts: data.affiliatePayoutsQueue.counts.requested, reviews: data.affiliateReviews.pagination.totalItems })),
  });

  const crm = useQuery({
    queryKey: ["crm", "overdue-count"],
    enabled: can("CRM_READ"),
    refetchInterval: 60_000,
    queryFn: () =>
      fetchQuery<{ crmContacts: { data: { counts: { overdue: number } } } }>({ query: CRM_OVERDUE }).then((data) => data.crmContacts.data.counts.overdue),
  });

  return {
    crmOverdue: crm.data,
    topUps: pending.data,
    contactMessages: contact.data,
    communityQueue: community.data,
    affiliatePayouts: affiliates.data?.payouts,
    affiliateReviews: affiliates.data?.reviews,
  };
}
