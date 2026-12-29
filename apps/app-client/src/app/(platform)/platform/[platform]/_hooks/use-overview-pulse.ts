"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

const OVERVIEW_PULSE = `
  query OverviewPulse {
    overviewPulse {
      pulse {
        students { active recent atRisk atRiskHigh }
        sessions { total done live upcoming next }
        attendanceToday { rate previousRate present marked }
        attendanceWeek { rate previousRate present marked }
        drawer { amountMinor currency count rate change }
        unpaid { amountMinor currency count rate change }
        collected { amountMinor currency count rate change }
        toGrade
        center
      }
    }
  }
`;

export type PulseAttendance = { rate: number | null; previousRate: number | null; present: number; marked: number };
export type PulseMoney = { amountMinor: number; currency: string | null; count: number; rate: number | null; change: number | null };

export type OverviewPulse = {
  students: { active: number; recent: number; atRisk: number | null; atRiskHigh: number | null } | null;
  sessions: { total: number; done: number; live: number; upcoming: number; next: string | null } | null;
  attendanceToday: PulseAttendance | null;
  attendanceWeek: PulseAttendance | null;
  drawer: PulseMoney | null;
  unpaid: PulseMoney | null;
  collected: PulseMoney | null;
  toGrade: number | null;
  center: boolean;
};

export function useOverviewPulse() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["overview-pulse", subdomain],
    staleTime: 60_000,
    queryFn: () => fetchQuery<{ overviewPulse: { pulse: OverviewPulse } }>({ query: OVERVIEW_PULSE }).then((data) => data.overviewPulse.pulse),
  });
}
