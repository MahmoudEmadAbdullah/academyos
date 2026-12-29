"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch, type FetchFn } from "@/hooks/core/use-fetch";
import type {
  PageBlock,
  PageSection,
  PreviewLink,
  ThemeEditorState,
  ThemePage,
} from "@/lib/types/platforms";

import ADD_BLOCK from "../_graphql/mutations/add-block";
import ADD_SECTION from "../_graphql/mutations/add-section";
import DISCARD_THEME_CHANGES from "../_graphql/mutations/discard-theme-changes";
import PUBLISH_THEME from "../_graphql/mutations/publish-theme";
import REMOVE_BLOCK from "../_graphql/mutations/remove-block";
import REMOVE_SECTION from "../_graphql/mutations/remove-section";
import REORDER_BLOCKS from "../_graphql/mutations/reorder-blocks";
import REORDER_SECTIONS from "../_graphql/mutations/reorder-sections";
import TOGGLE_SECTION from "../_graphql/mutations/toggle-section";
import UPDATE_BLOCK from "../_graphql/mutations/update-block";
import UPDATE_PAGE_META from "../_graphql/mutations/update-page-meta";
import UPDATE_SECTION from "../_graphql/mutations/update-section";
import UPDATE_THEME_SETTINGS from "../_graphql/mutations/update-theme-settings";
import THEME_EDITOR from "../_graphql/queries/theme-editor";
import THEME_PREVIEW_LINK from "../_graphql/queries/theme-preview-link";

export function useEditorCopyId(): string | null {
  return useSearchParams().get("copy");
}

function useEditorFetch(): FetchFn {
  const fetchQuery = useFetch();
  const copyId = useEditorCopyId();

  return useCallback(
    (options) => fetchQuery({ ...options, platformTheme: copyId }),
    [fetchQuery, copyId],
  );
}

export function useThemeEditor() {
  const fetchQuery = useEditorFetch();
  const { subdomain } = usePlatform();
  const copyId = useEditorCopyId();

  return useQuery({
    queryKey: ["theme-editor", subdomain, copyId],
    queryFn: () =>
      fetchQuery<{ themeEditor: { editor: ThemeEditorState } }>({
        query: THEME_EDITOR,
      }).then((data) => data.themeEditor.editor),
  });
}

export function useThemePreviewLink(path = "/") {
  const fetchQuery = useEditorFetch();
  const { subdomain } = usePlatform();
  const copyId = useEditorCopyId();

  return useQuery({
    queryKey: ["theme-preview-link", subdomain, path, copyId],
    queryFn: () =>
      fetchQuery<{ themePreviewLink: PreviewLink }>({
        query: THEME_PREVIEW_LINK,
        variables: { path, platformTheme: copyId },
      }).then((data) => data.themePreviewLink),
    staleTime: 25 * 60 * 1000,
  });
}

type PageResult = Record<string, { page?: ThemePage } | undefined>;

type EditorPatch = (editor: ThemeEditorState) => ThemeEditorState;

const replacePage = (editor: ThemeEditorState, page: ThemePage): ThemeEditorState => ({
  ...editor,
  pages: editor.pages.map((item) => (item.key === page.key ? { ...item, ...page } : item)),
  hasUnpublishedChanges: editor.hasUnpublishedChanges || page.state === "DRAFT",
});

// Editor writes run one at a time so parallel saves cannot overwrite each other.
const WRITE_CHAINS = new Map<string, Promise<unknown>>();

function enqueue<T>(key: string, run: () => Promise<T>): Promise<T> {
  const prev = WRITE_CHAINS.get(key) ?? Promise.resolve();
  const next = prev.then(run, run);
  WRITE_CHAINS.set(
    key,
    next.catch(() => undefined),
  );
  return next;
}

export const REORDER_SECTIONS_KEY = "reorder-sections";

function useEditorMutation<TInput>(
  query: string,
  optimistic?: (input: TInput) => EditorPatch,
  mutationKey?: string[],
) {
  const fetchQuery = useEditorFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const copyId = useEditorCopyId();
  const key = ["theme-editor", subdomain, copyId];
  return useMutation({
    mutationKey,
    mutationFn: (input: TInput) =>
      enqueue(key.join("|"), () => fetchQuery<PageResult>({ query, variables: { input } })),

    onMutate: async (input) => {
      if (!optimistic) return;

      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ThemeEditorState>(key);

      queryClient.setQueryData<ThemeEditorState>(key, (editor) =>
        editor ? optimistic(input)(editor) : editor,
      );

      return { previous };
    },

    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },

    onSuccess: (data) => {
      const page = Object.values(data ?? {})[0]?.page;

      if (!page) {
        void queryClient.invalidateQueries({ queryKey: key });
        return;
      }

      queryClient.setQueryData<ThemeEditorState>(key, (editor) =>
        editor ? replacePage(editor, page) : editor,
      );
    },
  });
}

function useEditorAction<TResult>(query: string) {
  const fetchQuery = useEditorFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: () => fetchQuery<TResult>({ query }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["theme-editor", subdomain] }),
  });
}

type SectionRef = { page: string; section: string };
type BlockRef = SectionRef & { block: string };

export const useAddSection = () =>
  useEditorMutation<{
    page: string;
    widget: string;
    settings?: Record<string, unknown>;
    position?: number;
  }>(ADD_SECTION);

export const useUpdateSection = () =>
  useEditorMutation<SectionRef & { settings: Record<string, unknown> }>(
    UPDATE_SECTION,
    (input) =>
      patchSection(input.page, input.section, (section) => ({
        ...section,
        settings: input.settings,
      })),
  );

const patchSection = (
  pageKey: string,
  sectionId: string,
  change: (section: PageSection) => PageSection,
): EditorPatch => (editor) => ({
  ...editor,
  pages: editor.pages.map((page) =>
    page.key !== pageKey
      ? page
      : {
          ...page,
          sections: page.sections.map((section) =>
            section.id === sectionId ? change(section) : section,
          ),
        },
  ),
});

export const useToggleSection = () =>
  useEditorMutation<SectionRef & { visible: boolean }>(TOGGLE_SECTION, (input) =>
    patchSection(input.page, input.section, (section) => ({
      ...section,
      visible: input.visible,
    })),
  );

export const useReorderSections = () =>
  useEditorMutation<{ page: string; sections: string[] }>(REORDER_SECTIONS, (input) => (editor) => ({
    ...editor,
    pages: editor.pages.map((page) =>
      page.key !== input.page
        ? page
        : {
            ...page,
            sections: [
              ...(input.sections
                .map((id) => page.sections.find((section) => section.id === id))
                .filter(Boolean) as PageSection[]),
              ...page.sections.filter((section) => !input.sections.includes(section.id)),
            ],
          },
    ),
  }), [REORDER_SECTIONS_KEY]);

export const useRemoveSection = () =>
  useEditorMutation<SectionRef>(REMOVE_SECTION, (input) => (editor) => ({
    ...editor,
    pages: editor.pages.map((page) =>
      page.key !== input.page
        ? page
        : { ...page, sections: page.sections.filter((section) => section.id !== input.section) },
    ),
  }));

export const useAddBlock = () =>
  useEditorMutation<
    SectionRef & { type: string; settings?: Record<string, unknown>; position?: number }
  >(ADD_BLOCK);

export const useUpdateBlock = () =>
  useEditorMutation<BlockRef & { settings: Record<string, unknown> }>(UPDATE_BLOCK, (input) =>
    patchSection(input.page, input.section, (section) => ({
      ...section,
      blocks: section.blocks.map((block) =>
        block.id === input.block ? { ...block, settings: input.settings } : block,
      ),
    })),
  );

export const useRemoveBlock = () =>
  useEditorMutation<BlockRef>(REMOVE_BLOCK, (input) =>
    patchSection(input.page, input.section, (section) => ({
      ...section,
      blocks: section.blocks.filter((block) => block.id !== input.block),
    })),
  );

export const useReorderBlocks = () =>
  useEditorMutation<SectionRef & { blocks: string[] }>(REORDER_BLOCKS, (input) =>
    patchSection(input.page, input.section, (section) => ({
      ...section,
      blocks: input.blocks
        .map((id) => section.blocks.find((block) => block.id === id))
        .filter(Boolean) as PageBlock[],
    })),
  );

export const useUpdatePageMeta = () =>
  useEditorMutation<{
    page: string;
    title?: string;
    seo?: { title?: string; description?: string; image?: string };
  }>(UPDATE_PAGE_META);

export const useUpdateThemeSettings = () =>
  useEditorMutation<{
    designTokens?: Record<string, unknown>;
    settings?: Record<string, unknown>;
  }>(UPDATE_THEME_SETTINGS);

export const usePublishTheme = () =>
  useEditorAction<{
    publishTheme: { message: string; publishedPages: number; publishedSettings: boolean };
  }>(PUBLISH_THEME);

export const useDiscardThemeChanges = () =>
  useEditorAction<{ discardThemeChanges: { message: string; discardedPages: number } }>(
    DISCARD_THEME_CHANGES,
  );
