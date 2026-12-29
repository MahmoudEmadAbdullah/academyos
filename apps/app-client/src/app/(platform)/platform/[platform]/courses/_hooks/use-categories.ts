"use client";

import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import COURSE_CATEGORIES from "../_graphql/queries/course-categories";
import CATEGORY_PRESETS from "../_graphql/queries/category-presets";
import SAVE_COURSE_CATEGORY from "../_graphql/mutations/save-course-category";
import DELETE_COURSE_CATEGORY from "../_graphql/mutations/delete-course-category";
import REORDER_COURSE_CATEGORIES from "../_graphql/mutations/reorder-course-categories";
import APPLY_CATEGORY_PRESET from "../_graphql/mutations/apply-category-preset";
import SAVE_COURSE_CATALOG_SETTINGS from "../_graphql/mutations/save-course-catalog-settings";
import SET_COURSE_CATEGORIES from "../_graphql/mutations/set-course-categories";
import MOVE_COURSES_TO_CATEGORY from "../_graphql/mutations/move-courses-to-category";
import type { CourseCatalogPreset, EnumKey } from "@academyos/enums";

export { CATEGORY_LIMITS } from "@academyos/constants";

export type CatalogPreset = EnumKey<typeof CourseCatalogPreset>;
export type LocalizedText = { ar: string; en: string };

export type CourseCategory = {
  _id: string;
  scid: string;
  parent: string | null;
  slug: string;
  name: string;
  shortName: string | null;
  description: string | null;
  icon: string | null;
  cover: string | null;
  coverUrl: string | null;
  position: number;
  hidden: boolean;
  courses: number;
  publishedCourses: number;
};

export type CatalogSettings = {
  preset: CatalogPreset;
  chosen: boolean;
  levelOne: LocalizedText;
  levelTwo: LocalizedText;
};

export type CategoriesData = {
  categories: CourseCategory[];
  settings: CatalogSettings;
  uncategorized: number;
  totalCourses: number;
};

export type PresetStage = {
  key: string;
  slug: string;
  icon: string;
  name: LocalizedText;
  grades: { number: number; slug: string; name: LocalizedText; short: LocalizedText }[];
};

export type SaveCategoryInput = {
  id?: string;
  parent?: string | null;
  name: string;
  shortName: string | null;
  slug?: string | null;
  description: string | null;
  icon: string | null;
  cover: string | null;
  hidden: boolean;
};

export type CategoryNode = { category: CourseCategory; children: CourseCategory[] };

export function buildTree(categories: CourseCategory[]): CategoryNode[] {
  const sorted = [...categories].sort((a, b) => a.position - b.position);
  return sorted
    .filter((item) => !item.parent)
    .map((category) => ({ category, children: sorted.filter((item) => item.parent === category._id) }));
}

export function usePick() {
  const locale = useLocale();
  return (text: LocalizedText) => (locale === "en" ? text.en || text.ar : text.ar || text.en);
}

const KEY = (subdomain: string) => ["course-categories", subdomain] as const;

export function useCourseCategories() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: KEY(subdomain),
    queryFn: () =>
      fetchQuery<{ courseCategories: CategoriesData }>({ query: COURSE_CATEGORIES }).then((data) => data.courseCategories),
  });
}

export function useCategoryPresets(enabled: boolean) {
  const fetchQuery = useFetch();

  return useQuery({
    queryKey: ["category-presets"],
    enabled,
    staleTime: Infinity,
    queryFn: () =>
      fetchQuery<{ categoryPresets: { stages: PresetStage[] } }>({ query: CATEGORY_PRESETS }).then(
        (data) => data.categoryPresets.stages,
      ),
  });
}

export function useCategoryActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: KEY(subdomain) });
    queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
    queryClient.invalidateQueries({ queryKey: ["picker-categories", subdomain] });
  };

  return {
    save: useMutation({
      mutationFn: (input: SaveCategoryInput) =>
        fetchQuery<{ saveCourseCategory: { category: CourseCategory } }>({ query: SAVE_COURSE_CATEGORY, variables: { input } }).then(
          (data) => data.saveCourseCategory.category,
        ),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: DELETE_COURSE_CATEGORY, variables: { id } }),
      onSuccess: refresh,
    }),
    reorder: useMutation({
      mutationFn: ({ parent, ids }: { parent: string | null; ids: string[] }) =>
        fetchQuery({ query: REORDER_COURSE_CATEGORIES, variables: { parent, ids } }),
      onMutate: ({ ids }) => {
        queryClient.setQueryData<CategoriesData>(KEY(subdomain), (current) => {
          if (!current) return current;
          const order = new Map(ids.map((id, index) => [id, index]));
          return {
            ...current,
            categories: current.categories.map((item) => (order.has(item._id) ? { ...item, position: order.get(item._id)! } : item)),
          };
        });
      },
      onSettled: refresh,
    }),
    applyPreset: useMutation({
      mutationFn: (stages: { key: string; grades: number[] }[]) =>
        fetchQuery<{ applyCategoryPreset: { created: number } }>({ query: APPLY_CATEGORY_PRESET, variables: { input: { stages } } }).then(
          (data) => data.applyCategoryPreset.created,
        ),
      onSuccess: refresh,
    }),
    saveSettings: useMutation({
      mutationFn: (input: { preset?: CatalogPreset; levelOne?: LocalizedText | null; levelTwo?: LocalizedText | null }) =>
        fetchQuery<{ saveCourseCatalogSettings: { settings: CatalogSettings } }>({
          query: SAVE_COURSE_CATALOG_SETTINGS,
          variables: { input },
        }).then((data) => data.saveCourseCatalogSettings.settings),
      onSuccess: (settings) => {
        queryClient.setQueryData<CategoriesData>(KEY(subdomain), (current) => (current ? { ...current, settings } : current));
        refresh();
      },
    }),
  };
}

export function useSetCourseCategories(courseId: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (categories: string[]) =>
      fetchQuery<{ setCourseCategories: { categories: string[] } }>({
        query: SET_COURSE_CATEGORIES,
        variables: { course: courseId, categories },
      }).then((data) => data.setCourseCategories.categories),
    onSuccess: (categories) => {
      queryClient.setQueryData<{ course: { categories?: string[] } } | undefined>(
        ["platform-course", subdomain, courseId],
        (current) => (current ? { ...current, course: { ...current.course, categories } } : current),
      );
      queryClient.invalidateQueries({ queryKey: KEY(subdomain) });
      queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
    },
  });
}

export function useMoveCourses() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: ({ courses, categories }: { courses: string[]; categories: string[] }) =>
      fetchQuery({ query: MOVE_COURSES_TO_CATEGORY, variables: { courses, categories } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY(subdomain) });
      queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
      queryClient.invalidateQueries({ queryKey: ["platform-course", subdomain] });
    },
  });
}
