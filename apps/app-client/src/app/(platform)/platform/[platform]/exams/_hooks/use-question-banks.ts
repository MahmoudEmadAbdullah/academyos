"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import CREATE_QUESTION_IMPORT_UPLOAD from "../_graphql/mutations/create-question-import-upload";
import IMPORT_QUESTIONS_FILE from "../_graphql/mutations/import-questions-file";
import QUESTION_IMPORT_TEMPLATE from "../_graphql/queries/question-import-template";
import QUESTION_BANKS from "../_graphql/queries/question-banks";
import QUESTIONS from "../_graphql/queries/questions";
import type { Difficulty, Paged, Question, QuestionBank, QuestionType } from "./types";
import {
  QUESTION_IMPORT_MAX_BYTES as SHEET_MAX_BYTES,
  QUESTION_IMPORT_MIME as SHEET_MIME,
} from "@academyos/constants";

export { SHEET_MAX_BYTES, SHEET_MIME };

export function useQuestionBanks(bank?: string, folder?: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["question-banks", subdomain, bank ?? null, folder ?? null],
    queryFn: () =>
      fetchQuery<{ questionBanks: { data: QuestionBank[] } }>({ query: QUESTION_BANKS, variables: { bank, folder } }).then(
        (data) => data.questionBanks.data,
      ),
  });
}

export type QuestionFilters = {
  page: number;
  limit: number;
  type?: QuestionType;
  difficulty?: Difficulty;
  search?: string;
};

export function useQuestions(bank: string, filters: QuestionFilters, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["questions", subdomain, bank, filters],
    queryFn: () =>
      fetchQuery<{ questions: Paged<Question> }>({ query: QUESTIONS, variables: { input: { bank, ...filters } } }).then(
        (data) => data.questions,
      ),
    placeholderData: (previous) => previous,
    enabled,
  });
}

export type ImportReport = {
  total: number;
  valid: number;
  imported: number;
  duplicates: number[];
  issues: { row: number; errors: string[] }[];
};

export type SheetError = "NOT_XLSX" | "TOO_LARGE" | "UPLOAD_FAILED";

export function useQuestionImport(bank: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  const template = useMutation({
    mutationFn: async () => {
      const { questionImportTemplate } = await fetchQuery<{
        questionImportTemplate: { data: { filename: string; mimetype: string; content: string } };
      }>({ query: QUESTION_IMPORT_TEMPLATE });
      const { filename, mimetype, content } = questionImportTemplate.data;

      const bytes = Uint8Array.from(atob(content), (char) => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: mimetype }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    },
  });

  const upload = useMutation({
    mutationFn: async (file: File): Promise<string> => {
      if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error("NOT_XLSX" satisfies SheetError);
      if (file.size > SHEET_MAX_BYTES) throw new Error("TOO_LARGE" satisfies SheetError);

      const { createQuestionImportUpload } = await fetchQuery<{
        createQuestionImportUpload: { data: { uploadUrl: string; key: string } };
      }>({
        query: CREATE_QUESTION_IMPORT_UPLOAD,
        variables: { input: { bank, mimetype: SHEET_MIME, sizeInBytes: file.size } },
      });
      const slot = createQuestionImportUpload.data;

      const uploaded = await fetch(slot.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": SHEET_MIME },
        body: file,
      }).catch(() => null);
      if (!uploaded?.ok) throw new Error("UPLOAD_FAILED" satisfies SheetError);

      return slot.key;
    },
  });

  const run = useMutation({
    mutationFn: ({ key, apply }: { key: string; apply: boolean }) =>
      fetchQuery<{ importQuestionsFile: { data: ImportReport } }>({
        query: IMPORT_QUESTIONS_FILE,
        variables: { input: { bank, key, apply, skipDuplicates: true } },
      }).then((data) => data.importQuestionsFile.data),
    onSuccess: (_report, { apply }) => {
      if (!apply) return;
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["questions", subdomain] }),
        queryClient.invalidateQueries({ queryKey: ["question-banks", subdomain] }),
      ]);
    },
  });

  return { template, upload, run };
}
