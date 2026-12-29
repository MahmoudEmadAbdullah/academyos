"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { AttendanceStatus as AttendanceStatusEnum, EnumKey } from "@academyos/enums";

const STUDENT_RECORD = `
  query StudentRecord($student: ID!) {
    studentRecord(student: $student) {
      name phone studentCode
      attendance { present late absent excused recent { session title startsAt status lateMinutes source } }
      courses { course title instructors { name photoUrl } completed total lessons { lesson title kind opened coverage completed homework } }
      assessments { exam title homework state status score maxScore released submittedAt closesAt }
      guardian { name phone email optedOut }
      edits { at title by from to reason }
      standing { score insufficient parts { key weight value } }
    }
  }
`;

export type AttendanceStatus = EnumKey<typeof AttendanceStatusEnum>;

export type StudentRecord = {
  name: string;
  phone: string | null;
  studentCode: string | null;
  attendance: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    recent: { session: string; title: string; startsAt: string; status: AttendanceStatus; lateMinutes: number; source: string }[];
  };
  courses: {
    course: string;
    title: string;
    instructors: { name: string; photoUrl: string | null }[];
    completed: number;
    total: number;
    lessons: { lesson: string; title: string; kind: string; opened: boolean; coverage: number | null; completed: boolean; homework: boolean }[];
  }[];
  assessments: {
    exam: string;
    title: string;
    homework: boolean;
    state: "not_started" | "in_progress" | "submitted" | "graded" | "missed";
    status: string | null;
    score: number | null;
    maxScore: number | null;
    released: boolean;
    submittedAt: string | null;
    closesAt: string | null;
  }[];
  guardian: { name: string | null; phone: string | null; email: string | null; optedOut: boolean } | null;
  edits: { at: string; title: string; by: string; from: AttendanceStatus | null; to: AttendanceStatus; reason: string }[];
  standing: { score: number | null; insufficient: boolean; parts: { key: "attendance" | "lessons" | "homework" | "grades"; weight: number; value: number | null }[] };
};

export function useStudentRecord(studentId: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["student-record", subdomain, studentId],
    queryFn: () => fetchQuery<{ studentRecord: StudentRecord }>({ query: STUDENT_RECORD, variables: { student: studentId } }).then((data) => data.studentRecord),
  });
}
