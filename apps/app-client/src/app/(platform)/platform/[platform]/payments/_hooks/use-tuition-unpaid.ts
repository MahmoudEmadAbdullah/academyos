"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { TuitionFlagState } from "../_components/tuition/tuition-flag";
import { REMIND_TUITION, TUITION_UNPAID } from "../_graphql/tuition-unpaid";
import type { TuitionKind, TuitionRef } from "./use-tuition";
import type { EnumKey, TuitionReminderChannel } from "@academyos/enums";

export type UnpaidRow = {
  student: string;
  name: string;
  code: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianReachable: boolean;
  hasEmail: boolean;
  hasWhatsapp: boolean;
  state: TuitionFlagState;
  dueMinor: number;
  arrearsMinor: number;
  lastEmailAt: string | null;
  lastWhatsappAt: string | null;
  items: {
    charge: string;
    course: TuitionRef | null;
    group: TuitionRef | null;
    kind: TuitionKind;
    amountMinor: number;
    paidMinor: number;
    remainingMinor: number;
    decision: boolean;
  }[];
};

export type TuitionUnpaid = {
  month: string;
  currency: string | null;
  summary: { students: number; dueMinor: number; decisions: number; expectedMinor: number; collectedMinor: number };
  courses: { course: TuitionRef; students: number; dueMinor: number }[];
  rows: UnpaidRow[];
};

export type ReminderSkip = "no_guardian" | "opted_out" | "no_email" | "no_whatsapp" | "cooldown" | "nothing_due";
export type ReminderResult = { student: string; status: "sent" | "skipped"; reason: ReminderSkip | null; whatsappUrl: string | null };

export function useTuitionUnpaid(filter: { month: string | null; course: string | null; group: string | null }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["tuition-unpaid", subdomain, filter],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ tuitionUnpaid: TuitionUnpaid }>({
        query: TUITION_UNPAID,
        variables: { input: { month: filter.month, course: filter.course, group: filter.group } },
      }).then((data) => data.tuitionUnpaid),
  });
}

export function useRemindTuition() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (input: { students: string[]; month: string; channel: EnumKey<typeof TuitionReminderChannel> }) =>
      fetchQuery<{ remindTuition: { sent: number; results: ReminderResult[] } }>({
        query: REMIND_TUITION,
        variables: { input: { students: input.students, month: input.month, channel: input.channel } },
      }).then((data) => data.remindTuition),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tuition-unpaid", subdomain] }),
  });
}
