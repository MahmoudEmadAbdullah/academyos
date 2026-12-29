"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

const TODAY_DESK = `
  query TodayDesk {
    todayDesk {
      sessions { _id title startsAt durationMin place online cancelled attendance present absent }
      tasks { attendanceMissing toGrade resultsReady guardianRequests }
    }
  }
`;

export type TodaySession = {
  _id: string;
  title: string;
  startsAt: string;
  durationMin: number;
  place: string | null;
  online: boolean;
  cancelled: boolean;
  attendance: "none" | "open" | "closed";
  present: number;
  absent: number;
};

export type TodayTasks = {
  attendanceMissing: number | null;
  toGrade: number | null;
  resultsReady: number | null;
  guardianRequests: number | null;
};

export function useTodayDesk() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["today-desk", subdomain],
    queryFn: () => fetchQuery<{ todayDesk: { sessions: TodaySession[] | null; tasks: TodayTasks } }>({ query: TODAY_DESK }).then((data) => data.todayDesk),
    refetchInterval: 5 * 60_000,
  });
}
