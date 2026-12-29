"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PaymentProviderKey, PaymentProviderKind } from "@/lib/types/commerce";

import { MEETING_SLUG } from "../_lib/meeting-slugs";
import type { MeetingProvider } from "./use-meeting-apps";
import type {
  AppCategory as AppCategoryEnum,
  AppState as AppStateEnum,
  EnumKey,
  EnumValue,
} from "@academyos/enums";

export const APP_CATEGORIES = ["payments", "messaging", "meetings"] as const;
export type AppCategory = (typeof APP_CATEGORIES)[number];

export type AppState = EnumValue<typeof AppStateEnum>;

export type AppLogoSpec =
  | { kind: "image"; src: string; color: string; mark: string }
  | { kind: "brand"; brand: "whatsapp" | "zoom" | "google-meet" };

export type AppPayment = {
  key: PaymentProviderKey;
  kind: PaymentProviderKind;
  name: string;
  tagline: string;
  description: string;
  markets: string[];
  currencies: string[] | null;
  brandColor: string;
  brandMark: string;
  logo: string;
  singleton: boolean;
};

export type AppMeeting = {
  provider: MeetingProvider;
  freeLimitMin: number;
  email: string | null;
  displayName: string | null;
  freeTier: boolean | null;
};

export type AppEntry = {
  id: string;
  category: AppCategory;
  name: string;
  kicker: string;
  tagline: string;
  description: string;
  logo: AppLogoSpec;
  state: AppState;
  detail: string | null;
  manageHref: string;
  isNew: boolean;
  editable: boolean;
  installationIds: string[];
  payment: AppPayment | null;
  meeting: AppMeeting | null;
};

type ApiApp = {
  id: string;
  category: EnumKey<typeof AppCategoryEnum>;
  state: EnumKey<typeof AppStateEnum>;
  editable: boolean;
  isNew: boolean;
  installationIds: string[];
  payment: AppPayment | null;
  meeting: AppMeeting | null;
  whatsapp: { phone: string | null; verifiedName: string | null } | null;
};

const PLATFORM_APPS = `
  query PlatformApps {
    platformApps {
      success
      apps {
        id category state editable isNew installationIds
        payment { key kind name tagline description markets currencies brandColor brandMark logo singleton }
        meeting { provider freeLimitMin email displayName freeTier }
        whatsapp { phone verifiedName }
      }
    }
  }
`;

export const appsCatalogKey = (subdomain: string) => ["platform-apps", subdomain] as const;

export function useAppsCatalog({ enabled = true }: { enabled?: boolean } = {}) {
  const t = useTranslations("apps");
  const fetchQuery = useFetch();
  const { subdomain, can } = usePlatform();
  const access = {
    payments: can("PLATFORM_PAYMENTS_WRITE"),
    messaging: can("PLATFORM_WHATSAPP_READ"),
    meetings: can("PLATFORM_SCHEDULE_READ"),
  } satisfies Record<AppCategory, boolean>;

  const query = useQuery({
    queryKey: appsCatalogKey(subdomain),
    enabled: enabled && (access.payments || access.messaging || access.meetings),
    queryFn: () => fetchQuery<{ platformApps: { apps: ApiApp[] } }>({ query: PLATFORM_APPS }).then((data) => data.platformApps.apps),
  });

  const entries = useMemo<AppEntry[]>(
    () =>
      (query.data ?? []).map((app): AppEntry => {
        const state = app.state.toLowerCase() as AppState;
        const installed = state === "installed" || state === "broken";
        const common = {
          id: app.id,
          category: app.category.toLowerCase() as AppCategory,
          state,
          isNew: app.isNew,
          editable: app.editable,
          installationIds: app.installationIds,
          payment: app.payment,
          meeting: app.meeting,
        };

        if (app.payment) {
          const payment = app.payment;
          return {
            ...common,
            name: payment.name,
            kicker: t(payment.kind === "GATEWAY" ? "market.kicker.gateway" : "market.kicker.manual"),
            tagline: payment.tagline,
            description: payment.description,
            logo: { kind: "image", src: payment.logo, color: payment.brandColor, mark: payment.brandMark },
            detail: app.installationIds.length > 1 ? t("market.installations", { count: app.installationIds.length }) : null,
            manageHref: app.installationIds[0] ? `/apps/payments/${app.installationIds[0]}` : "/apps",
          };
        }

        if (app.meeting) {
          const provider = app.meeting.provider;
          return {
            ...common,
            name: t(`meetings.${provider}.name`),
            kicker: t("market.kicker.meeting", { company: provider === "ZOOM" ? "Zoom" : "Google" }),
            tagline: t(`market.meetingTagline.${provider}`),
            description: t(`meetings.${provider}.description`),
            logo: { kind: "brand", brand: provider === "ZOOM" ? "zoom" : "google-meet" },
            detail: installed ? (app.meeting.email ?? app.meeting.displayName) : null,
            manageHref: `/apps/meetings/${MEETING_SLUG[provider]}`,
          };
        }

        return {
          ...common,
          name: t("whatsapp.name"),
          kicker: t("market.kicker.whatsapp"),
          tagline: t("market.whatsappTagline"),
          description: t("whatsapp.description"),
          logo: { kind: "brand", brand: "whatsapp" },
          detail: app.whatsapp?.phone ?? null,
          manageHref: "/apps/whatsapp",
        };
      }),
    [query.data, t],
  );

  return {
    access,
    entries,
    installed: entries.filter((entry) => entry.state === "installed" || entry.state === "broken"),
    isPending: query.isPending && query.fetchStatus !== "idle",
    isError: query.isError,
    refetch: () => query.refetch(),
  };
}
