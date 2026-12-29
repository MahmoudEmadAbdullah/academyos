"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DateRange } from "@/components/custom/date-range-filter";
import { useFetch } from "@/hooks/core/use-fetch";

import ADD_CAMPAIGN_COST from "../_graphql/add-campaign-cost";
import CAMPAIGN_LINK_SLUG_AVAILABLE from "../_graphql/campaign-link-slug-available";
import CAMPAIGN_LINKS from "../_graphql/campaign-links";
import CREATE_CAMPAIGN_LINK from "../_graphql/create-campaign-link";
import CREATE_MARKETING_CAMPAIGN from "../_graphql/create-marketing-campaign";
import CREATE_MARKETING_ITEM from "../_graphql/create-marketing-item";
import MARKETING_CAMPAIGN from "../_graphql/marketing-campaign";
import MARKETING_CAMPAIGNS from "../_graphql/marketing-campaigns";
import MARKETING_ITEMS from "../_graphql/marketing-items";
import MARKETING_OPTIONS from "../_graphql/marketing-options";
import MARKETING_OVERVIEW from "../_graphql/marketing-overview";
import MARKETING_SIGNUPS from "../_graphql/marketing-signups";
import UPDATE_CAMPAIGN_LINK from "../_graphql/update-campaign-link";
import UPDATE_MARKETING_CAMPAIGN from "../_graphql/update-marketing-campaign";
import UPDATE_MARKETING_ITEM from "../_graphql/update-marketing-item";
import USER_MARKETING_ATTRIBUTION from "../_graphql/user-marketing-attribution";
import VOID_CAMPAIGN_COST from "../_graphql/void-campaign-cost";
import type { MarketingDimension, MarketingItemStatus, MarketingShelf } from "@academyos/constants";
import {
  ATTRIBUTION_MODELS,
  MARKETING_CAMPAIGN_STATUSES as CAMPAIGN_STATUSES,
  MARKETING_LINK_STATUSES as LINK_STATUSES,
} from "@academyos/constants";

export {
  MARKETING_CODE_PATTERN as CODE_PATTERN,
  MARKETING_SLUG_PATTERN as SLUG_PATTERN,
} from "@academyos/constants";

export { ATTRIBUTION_MODELS, CAMPAIGN_STATUSES, LINK_STATUSES };

export type AttributionModel = (typeof ATTRIBUTION_MODELS)[number];
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export type LinkStatus = (typeof LINK_STATUSES)[number];
export type Shelf = MarketingShelf;
export const CURRENCY = "EGP";
export const SIGNUPS_PAGE_SIZE = 25;

export type Metrics = {
  clicks: number;
  visitors: number;
  signups: number;
  platforms: number;
  activated: number;
  customers: number;
  firstRevenueMinor: number;
  laterRevenueMinor: number;
  matured: number;
  costMinor: number;
  signupRate: number | null;
  platformRate: number | null;
  activationRate: number | null;
  customerRate: number | null;
  cplMinor: number | null;
  cacMinor: number | null;
  roas: number | null;
  roasToDate: number | null;
  lowSample: boolean;
  maturity: number | null;
};

export type ReportRow = { key: string; label: string | null; detail: string | null; registered: boolean; metrics: Metrics };
export type Dimension =
  MarketingDimension;

export type Report = {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  windowDays: number;
  model: AttributionModel;
  lastOnly: Dimension[];
  internalUsers: number;
  totals: Metrics;
  previous: Metrics;
  daily: { day: string; signups: number; attributed: number; customers: number }[];
  dimensions: { dimension: Dimension; truncated: boolean; rows: ReportRow[] }[];
  journeys: { first: { source: string | null; campaign: string | null }; last: { source: string | null; campaign: string | null }; signups: number; customers: number }[];
};

export type Ref = { _id: string; name: string; code: string };
export type Change = { at: string; by: string; field: string; from: string | null; to: string | null };

export type Campaign = {
  _id: string;
  code: string;
  name: string;
  goal: string | null;
  startsOn: string | null;
  endsOn: string | null;
  budgetMinor: number | null;
  status: CampaignStatus;
  linksCount: number;
  createdAt: string | null;
  metrics: Metrics | null;
  history: Change[];
};

export type Item = {
  _id: string;
  shelf: Shelf;
  code: string;
  name: string;
  kind: string;
  category: string | null;
  description: string | null;
  thumbnail: string | null;
  status: MarketingItemStatus;
  createdAt: string | null;
  metrics: Metrics | null;
};

export type Link = {
  _id: string;
  slug: string;
  shortUrl: string;
  title: string | null;
  source: string;
  medium: string;
  destination: string;
  status: LinkStatus;
  expiresAt: string | null;
  tags: string[];
  note: string | null;
  createdAt: string | null;
  campaign: Ref | null;
  content: Ref | null;
  audience: Ref | null;
  metrics: Metrics | null;
  history: Change[];
};

export type Cost = {
  _id: string;
  campaign: string;
  link: string | null;
  from: string;
  to: string;
  amountMinor: number;
  note: string | null;
  createdBy: string;
  createdAt: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  original: { amount: number; currency: string; rate: number } | null;
};

type Tag = { source: string | null; medium: string | null; campaign: string | null; content: string | null; term: string | null };
export type Signup = {
  registeredAt: string;
  method: string;
  client: string;
  landing: string | null;
  referrerHost: string | null;
  adIds: string[];
  heardFrom: string | null;
  segment: string | null;
  students: string | null;
  subject: string | null;
  referral: string | null;
  platforms: number;
  firstPaidAt: string | null;
  cashMinor: number;
  user: { _id: string; fullname: string; email: string | null; phone: string | null } | null;
  last: Tag | null;
  first: Tag | null;
  campaign: Ref | null;
  firstCampaign: Ref | null;
  link: Ref | null;
  content: Ref | null;
  audience: Ref | null;
  page: { kind: string; slug: string; cta: string | null } | null;
};

export type Options = {
  sources: string[];
  mediums: string[];
  heardFrom: string[];
  segments: string[];
  students: string[];
  contentKinds: string[];
  audienceKinds: string[];
  windows: number[];
  defaultWindow: number;
  minSample: number;
  shortUrlBase: string;
  linkHosts: string[];
};

export type ReportSettings = { range: DateRange; windowDays: number; model: AttributionModel; includeInternal: boolean };

const toInput = (settings: ReportSettings) => ({
  from: settings.range.from || null,
  to: settings.range.to || null,
  windowDays: settings.windowDays,
  model: settings.model,
  includeInternal: settings.includeInternal,
});

const KEY = ["marketing"] as const;

export function useMarketingOptions() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "options"],
    staleTime: Infinity,
    queryFn: () => fetchQuery<{ marketingOptions: { data: Options } }>({ query: MARKETING_OPTIONS }).then((data) => data.marketingOptions.data),
  });
}

export function useMarketingOverview(settings: ReportSettings) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "overview", settings],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ marketingOverview: { data: Report } }>({ query: MARKETING_OVERVIEW, variables: { input: toInput(settings) } }).then(
        (data) => data.marketingOverview.data,
      ),
  });
}

export function useMarketingCampaigns(settings: ReportSettings, status: CampaignStatus | null) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "campaigns", settings, status],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ marketingCampaigns: { from: string; to: string; data: Campaign[] } }>({
        query: MARKETING_CAMPAIGNS,
        variables: { input: toInput(settings), status },
      }).then((data) => data.marketingCampaigns),
  });
}

export function useMarketingCampaign(id: string, settings: ReportSettings) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "campaign", id, settings],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ marketingCampaign: { data: { campaign: Campaign; report: Report; links: Link[]; costs: Cost[] } } }>({
        query: MARKETING_CAMPAIGN,
        variables: { id, input: toInput(settings) },
      }).then((data) => data.marketingCampaign.data),
  });
}

export function useMarketingItems(shelf: Shelf | null, includeArchived: boolean, settings: ReportSettings) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "items", shelf, includeArchived, settings],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ marketingItems: { data: Item[] } }>({
        query: MARKETING_ITEMS,
        variables: { shelf, includeArchived, input: toInput(settings) },
      }).then((data) => data.marketingItems.data),
  });
}

export function useCampaignLinks(filter: { campaign?: string | null; status?: LinkStatus | null; source?: string | null; search?: string }, settings: ReportSettings) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "links", filter, settings],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ campaignLinks: { data: Link[] } }>({
        query: CAMPAIGN_LINKS,
        variables: { input: { ...toInput(settings), campaign: filter.campaign || null, status: filter.status || null, source: filter.source || null, search: filter.search || null } },
      }).then((data) => data.campaignLinks.data),
  });
}

export type SignupFilters = {
  campaign?: string | null;
  link?: string | null;
  source?: string | null;
  heardFrom?: string | null;
  segment?: string | null;
  tracked?: boolean | null;
  paid?: boolean | null;
};

export function useMarketingSignups(settings: ReportSettings, filters: SignupFilters, page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "signups", settings, filters, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ marketingSignups: { data: { total: number; page: number; limit: number; from: string; to: string; rows: Signup[] } } }>({
        query: MARKETING_SIGNUPS,
        variables: { input: { ...toInput(settings), ...filters, page, limit: SIGNUPS_PAGE_SIZE } },
      }).then((data) => data.marketingSignups.data),
  });
}

export function useSignupsExport() {
  const fetchQuery = useFetch();
  return async (settings: ReportSettings, filters: SignupFilters): Promise<Signup[]> => {
    const rows: Signup[] = [];
    for (let page = 1; page <= 200; page++) {
      const data = await fetchQuery<{ marketingSignups: { data: { total: number; rows: Signup[] } } }>({
        query: MARKETING_SIGNUPS,
        variables: { input: { ...toInput(settings), ...filters, page, limit: 100 } },
      });
      rows.push(...data.marketingSignups.data.rows);
      if (rows.length >= data.marketingSignups.data.total || !data.marketingSignups.data.rows.length) break;
    }
    return rows;
  };
}

export function useUserMarketingAttribution(userId: string | null, enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "user", userId],
    enabled: Boolean(userId) && enabled,
    queryFn: () =>
      fetchQuery<{ userMarketingAttribution: { data: Signup | null } }>({ query: USER_MARKETING_ATTRIBUTION, variables: { userId } }).then(
        (data) => data.userMarketingAttribution.data,
      ),
  });
}

export function useSlugAvailable() {
  const fetchQuery = useFetch();
  return (slug: string) =>
    fetchQuery<{ campaignLinkSlugAvailable: { available: boolean } }>({ query: CAMPAIGN_LINK_SLUG_AVAILABLE, variables: { slug } }).then(
      (data) => data.campaignLinkSlugAvailable.available,
    );
}

function useAction<V extends Record<string, unknown>, R = { message: string }>(query: string, name: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: V) => fetchQuery<Record<string, R>>({ query, variables }).then((data) => data[name]),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export type CampaignInput = { name?: string; goal?: string | null; startsOn?: string | null; endsOn?: string | null; budgetMinor?: number | null; status?: CampaignStatus };
export type ItemInput = { shelf?: Shelf; name?: string; kind?: string; category?: string | null; description?: string | null; thumbnail?: string | null; status?: MarketingItemStatus };
export type CreateLinkInput = {
  campaign: string;
  source: string;
  medium: string;
  content?: string | null;
  audience?: string | null;
  destination: string;
  slug?: string | null;
  title?: string | null;
  expiresAt?: string | null;
  tags?: string[];
  note?: string | null;
};
export type UpdateLinkInput = { title?: string | null; destination?: string; status?: LinkStatus; expiresAt?: string | null; clearExpiry?: boolean; note?: string | null };
export type CostInput = { campaign: string; link?: string | null; from: string; to: string; amountMinor: number; note?: string | null };

export const useCreateCampaign = () => useAction<{ input: CampaignInput }, { message: string; data: { _id: string; code: string } }>(CREATE_MARKETING_CAMPAIGN, "createMarketingCampaign");
export const useUpdateCampaign = () => useAction<{ id: string; input: CampaignInput }>(UPDATE_MARKETING_CAMPAIGN, "updateMarketingCampaign");
export const useCreateItem = () => useAction<{ input: ItemInput }>(CREATE_MARKETING_ITEM, "createMarketingItem");
export const useUpdateItem = () => useAction<{ id: string; input: ItemInput }>(UPDATE_MARKETING_ITEM, "updateMarketingItem");
export const useCreateLink = () =>
  useAction<{ input: CreateLinkInput }, { message: string; data: { _id: string; slug: string; shortUrl: string } }>(CREATE_CAMPAIGN_LINK, "createCampaignLink");
export const useUpdateLink = () => useAction<{ id: string; input: UpdateLinkInput }>(UPDATE_CAMPAIGN_LINK, "updateCampaignLink");
export const useAddCost = () => useAction<{ input: CostInput }>(ADD_CAMPAIGN_COST, "addCampaignCost");
export const useVoidCost = () => useAction<{ id: string }>(VOID_CAMPAIGN_COST, "voidCampaignCost");
