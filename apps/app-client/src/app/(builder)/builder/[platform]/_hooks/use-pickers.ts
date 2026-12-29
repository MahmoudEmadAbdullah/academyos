"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PICKER_COURSES from "../_graphql/queries/picker-courses";
import PICKER_MENUS from "../_graphql/queries/picker-menus";
import PICKER_OFFERS from "../_graphql/queries/picker-offers";
import PICKER_CATEGORIES from "../_graphql/queries/picker-categories";
import PICKER_INSTRUCTORS from "../_graphql/queries/picker-instructors";
import type { CourseAccess, CourseStatus, EnumKey, OfferScope } from "@academyos/enums";

export type PickerCourse = {
  _id: string;
  title: string;
  slug: string;
  status: EnumKey<typeof CourseStatus>;
  access: EnumKey<typeof CourseAccess> | null;
  stats: { lessons: number };
};

export type PickerMenu = {
  _id: string;
  handle: string;
  title: string;
  items: { id: string; title: string; children: { id: string }[] }[];
};

const PAGE_SIZE = 30;

export function usePickerCourses({ search, pages, pinned }: { search: string; pages: number; pinned: string[] }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["picker-courses", subdomain, search, pages, pinned.join(",")],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const results = await Promise.all(
        Array.from({ length: pages }, (_, index) =>
          fetchQuery<{
            platformCourses: { data: PickerCourse[]; pagination: { totalItems: number; hasNext: boolean } };
          }>({
            query: PICKER_COURSES,
            variables: { input: { search: search || undefined, page: index + 1, limit: PAGE_SIZE, selected: pinned } },
          }).then((data) => data.platformCourses),
        ),
      );
      return {
        courses: results.flatMap((result) => result.data),
        total: results[0]?.pagination.totalItems ?? 0,
        hasNext: results.at(-1)?.pagination.hasNext ?? false,
      };
    },
  });
}

export function usePickerMenus(enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-menus", subdomain, "picker"],
    enabled,
    queryFn: () =>
      fetchQuery<{ platformMenus: { menus: PickerMenu[] } }>({ query: PICKER_MENUS }).then(
        (data) => data.platformMenus.menus,
      ),
  });
}

export type PickerOffer = {
  _id: string;
  title: string;
  scope: EnumKey<typeof OfferScope>;
  priceMinor: number;
  durationDays: number | null;
  active: boolean;
  course: { title: string } | null;
  courses: { title: string }[];
};

export function usePickerOffers() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["picker-offers", subdomain],
    queryFn: () =>
      fetchQuery<{ platformOffers: { offers: PickerOffer[]; currency: string | null } }>({ query: PICKER_OFFERS }).then(
        (data) => data.platformOffers,
      ),
  });
}

export type PickerInstructor = {
  _id: string;
  name: string;
  title: string | null;
  photoUrl: string | null;
  visible: boolean;
  publishedCourses: number;
};

export function usePickerInstructors() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["picker-instructors", subdomain],
    queryFn: () =>
      fetchQuery<{ platformInstructors: { instructors: PickerInstructor[] } }>({ query: PICKER_INSTRUCTORS }).then(
        (data) => data.platformInstructors.instructors,
      ),
  });
}

export type PickerCategory = {
  _id: string;
  parent: string | null;
  name: string;
  shortName: string | null;
  hidden: boolean;
  publishedCourses: number;
  position: number;
};

export function usePickerCategories() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["picker-categories", subdomain],
    queryFn: () =>
      fetchQuery<{ courseCategories: { categories: PickerCategory[] } }>({ query: PICKER_CATEGORIES }).then((data) =>
        [...data.courseCategories.categories].sort((a, b) => a.position - b.position),
      ),
  });
}
