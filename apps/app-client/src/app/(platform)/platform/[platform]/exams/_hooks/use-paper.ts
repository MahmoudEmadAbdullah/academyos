"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import CREATE_PAPER_SCAN_UPLOAD from "../_graphql/mutations/create-paper-scan-upload";
import CREATE_PAPER_SCAN_UPLOAD_BY_LINK from "../_graphql/mutations/create-paper-scan-upload-by-link";
import PREPARE_PAPER_BLANK_SHEETS from "../_graphql/mutations/prepare-paper-blank-sheets";
import PAPER_STUDENT_CODES from "../_graphql/mutations/paper-student-codes";
import PREPARE_PAPER_SHEETS from "../_graphql/mutations/prepare-paper-sheets";
import REGISTER_PAPER_SCANS from "../_graphql/mutations/register-paper-scans";
import REGISTER_PAPER_SCANS_BY_LINK from "../_graphql/mutations/register-paper-scans-by-link";
import PAPER_LOOSE_SHEETS from "../_graphql/queries/paper-loose-sheets";
import PAPER_MARKS_QUEUE from "../_graphql/queries/paper-marks-queue";
import PAPER_OVERVIEW from "../_graphql/queries/paper-overview";
import PAPER_PROGRESS from "../_graphql/queries/paper-progress";
import { prepareScanFile } from "./paper-image";
import type { PageInfo } from "@academyos/frontend-shared/components/custom/data-pager";

import type { PaperMark, Question } from "./types";
import type {
  EnumKey,
  ExamStatus,
  PaperScanProblem as PaperScanProblemEnum,
  PaperScanStatus as PaperScanStatusEnum,
  PaperStudentCodeIssue as PaperStudentCodeIssueEnum,
} from "@academyos/enums";
import {
  PAPER_SCAN_IMAGE_MAX_BYTES as PAPER_IMAGE_MAX_BYTES,
  PAPER_SCAN_MIMES,
  PAPER_SCAN_PDF_MAX_BYTES as PAPER_PDF_MAX_BYTES,
} from "@academyos/constants";

export { PAPER_IMAGE_MAX_BYTES, PAPER_PDF_MAX_BYTES, PAPER_SCAN_MIMES };

export type PaperPoint = { x: number; y: number };
export type PaperRect = { x: number; y: number; w: number; h: number };

export type PaperGeometry = {
  pageWidth: number;
  pageHeight: number;
  markerSize: number;
  bubbleRadius: number;
  bubbleRowHeight: number;
  markers: PaperPoint[];
  codeCells: PaperRect[];
  nameBox: PaperRect;
  studentCode?: { area: PaperRect; rows: PaperBubbleRow[]; writeBoxes: PaperRect[] };
};

export type PaperBubbleRow = {
  question: string;
  number: number;
  x: number;
  y: number;
  choices: { value: string; label: string; cx: number; cy: number }[];
};

export type PaperBox = PaperRect & { question: string; number: number; lines: number };

export type PaperFormLayout = {
  form: string;
  index: number;
  version: number;
  pages: { bubbles: PaperBubbleRow[]; boxes: PaperBox[] }[];
};

export type PaperSheet = {
  platformAccount: string | null;
  copy: number | null;
  generic?: boolean;
  name: string | null;
  formIndex: number;
  pages: { label: string; bits: boolean[] }[];
};

export type PaperSheets = { geometry: PaperGeometry; forms: PaperFormLayout[]; sheets: PaperSheet[] };

export type PaperScanProblem = EnumKey<typeof PaperScanProblemEnum>;
export type PaperScanStatus = EnumKey<typeof PaperScanStatusEnum>;

export type PaperScan = {
  _id: string;
  mimetype: string;
  sizeInBytes: number;
  status: PaperScanStatus;
  problem: PaperScanProblem | null;
  createdAt: string | null;
  processedAt: string | null;
  pages: { index: number; status: PaperScanStatus; problem: PaperScanProblem | null; name: string | null; sheetPage: number | null; review: number; copy: number | null }[];
};

export type PaperProgress = {
  students: number;
  printed: number;
  received: number;
  complete: number;
  marksToReview: number;
  essaysToGrade: number;
  unassigned: number;
  ai: { configured: boolean; suggested: number; checked: number; agreed: number };
  missing: { platformAccount: string; name: string | null }[];
  scans: PaperScan[];
};

export type PaperMarkRow = {
  attempt: string;
  name: string | null;
  number: number;
  question: Pick<Question, "_id" | "source" | "type" | "score" | "text" | "options" | "correctOption" | "correctBoolean">;
  answer: { question: string; option: string | null; boolean: boolean | null; mark: PaperMark | null; cropUrl: string | null };
};

const REGISTER_BATCH = 50;

export function usePrepareSheets(exam: string) {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (accounts?: string[]) =>
      fetchQuery<{ preparePaperSheets: { message: string; data: PaperSheets } }>({
        query: PREPARE_PAPER_SHEETS,
        variables: { input: { exam, accounts: accounts?.length ? accounts : null } },
      }).then((data) => data.preparePaperSheets.data),
  });
}

export function usePaperProgress(exam: string, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "paper-progress"],
    enabled,
    queryFn: () =>
      fetchQuery<{ paperProgress: { data: PaperProgress } }>({ query: PAPER_PROGRESS, variables: { exam } }).then(
        (data) => data.paperProgress.data,
      ),
    refetchInterval: (query) =>
      query.state.data?.scans.some((scan) => scan.status === "UPLOADED" || scan.status === "PROCESSING") ? 4000 : false,
  });
}

export type UploadState = { name: string; status: "uploading" | "done" | "failed"; error?: string };

type Uploader = {
  slot: (mimetype: string, sizeInBytes: number) => Promise<{ uploadUrl: string; key: string }>;
  register: (keys: string[]) => Promise<unknown>;
};

export async function uploadPaperFiles(files: File[], uploader: Uploader, onProgress: (states: UploadState[]) => void) {
  const states: UploadState[] = files.map((file) => ({ name: file.name, status: "uploading" }));
  const report = () => onProgress([...states]);
  report();

  const keys: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = await prepareScanFile(files[i]);
    const max = file.mimetype === "application/pdf" ? PAPER_PDF_MAX_BYTES : PAPER_IMAGE_MAX_BYTES;

    if (!(PAPER_SCAN_MIMES as readonly string[]).includes(file.mimetype)) {
      states[i] = { ...states[i], status: "failed", error: "TYPE" };
    } else if (file.body.size > max) {
      states[i] = { ...states[i], status: "failed", error: "SIZE" };
    } else {
      try {
        const slot = await uploader.slot(file.mimetype, file.body.size);
        const put = await fetch(slot.uploadUrl, { method: "PUT", headers: { "Content-Type": file.mimetype }, body: file.body }).catch(() => null);
        if (!put?.ok) throw new Error("UPLOAD");
        keys.push(slot.key);
        states[i] = { ...states[i], status: "done" };
      } catch (error) {
        states[i] = { ...states[i], status: "failed", error: error instanceof Error ? error.message : "UPLOAD" };
      }
    }
    report();
  }

  for (let start = 0; start < keys.length; start += REGISTER_BATCH) await uploader.register(keys.slice(start, start + REGISTER_BATCH));
  return { uploaded: keys.length, failed: states.filter((state) => state.status === "failed").length };
}

export function useUploadPaperScans(exam: string, onProgress: (states: UploadState[]) => void) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (files: File[]) =>
      uploadPaperFiles(
        files,
        {
          slot: (mimetype, sizeInBytes) =>
            fetchQuery<{ createPaperScanUpload: { data: { uploadUrl: string; key: string } } }>({
              query: CREATE_PAPER_SCAN_UPLOAD,
              variables: { input: { exam, mimetype, sizeInBytes } },
            }).then((data) => data.createPaperScanUpload.data),
          register: (keys) => fetchQuery({ query: REGISTER_PAPER_SCANS, variables: { input: { exam, keys } } }),
        },
        onProgress,
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["exam", subdomain, exam] }),
  });
}

export function useUploadByLink(token: string, onProgress: (states: UploadState[]) => void) {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (files: File[]) =>
      uploadPaperFiles(
        files,
        {
          slot: (mimetype, sizeInBytes) =>
            fetchQuery<{ createPaperScanUploadByLink: { data: { uploadUrl: string; key: string } } }>({
              query: CREATE_PAPER_SCAN_UPLOAD_BY_LINK,
              variables: { input: { token, mimetype, sizeInBytes } },
              anonymous: true,
            }).then((data) => data.createPaperScanUploadByLink.data),
          register: (keys) => fetchQuery({ query: REGISTER_PAPER_SCANS_BY_LINK, variables: { input: { token, keys } }, anonymous: true }),
        },
        onProgress,
      ),
  });
}

export function usePaperMarks(exam: string, page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "paper-marks", page],
    queryFn: () =>
      fetchQuery<{ paperMarksQueue: { data: PaperMarkRow[]; pagination: PageInfo } }>({
        query: PAPER_MARKS_QUEUE,
        variables: { input: { exam, page, limit: 30 } },
      }).then((data) => data.paperMarksQueue),
  });
}

export function usePrepareBlankSheets(exam: string) {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: ({ count, generic = false }: { count: number; generic?: boolean }) =>
      fetchQuery<{ preparePaperBlankSheets: { data: PaperSheets } }>({
        query: PREPARE_PAPER_BLANK_SHEETS,
        variables: { input: { exam, count, generic } },
      }).then((data) => data.preparePaperBlankSheets.data),
  });
}

export type PaperStudentCode = { platformAccount: string; name: string | null; studentCode: string };

export function usePaperStudentCodes(exam: string) {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: () =>
      fetchQuery<{ paperStudentCodes: { data: PaperStudentCode[] } }>({ query: PAPER_STUDENT_CODES, variables: { exam } }).then(
        (data) => data.paperStudentCodes.data,
      ),
  });
}

export type PaperStudentCodeIssue = EnumKey<typeof PaperStudentCodeIssueEnum>;

export type PaperLooseCopy = {
  copy: number;
  formIndex: number;
  read: number;
  pages: number;
  nameCropUrl: string | null;
  generic: boolean;
  codeCropUrl: string | null;
  codeRead: string | null;
  codeIssue: PaperStudentCodeIssue | null;
};

export function usePaperLooseSheets(exam: string, enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "paper-loose"],
    enabled,
    queryFn: () =>
      fetchQuery<{ paperLooseSheets: { data: PaperLooseCopy[] } }>({ query: PAPER_LOOSE_SHEETS, variables: { exam } }).then(
        (data) => data.paperLooseSheets.data,
      ),
  });
}

export type PaperExamOverview = {
  printed: number;
  received: number;
  graded: number;
  average: number | null;
  below: number;
  marksToReview: number;
  essaysToGrade: number;
  unassigned: number;
  exam: { _id: string; title: string; status: EnumKey<typeof ExamStatus>; resultsReleasedAt: string | null; createdAt: string | null; counts: { questions: number } };
};

export function usePaperOverview() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, "paper-overview"],
    queryFn: () => fetchQuery<{ paperOverview: { data: PaperExamOverview[] } }>({ query: PAPER_OVERVIEW }).then((data) => data.paperOverview.data),
  });
}
