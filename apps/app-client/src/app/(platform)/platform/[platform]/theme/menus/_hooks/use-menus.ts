"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PLATFORM_MENUS from "../_graphql/queries/platform-menus";
import MENU_TARGETS from "../_graphql/queries/menu-targets";
import SAVE_MENU from "../_graphql/mutations/save-menu";
import DELETE_MENU from "../_graphql/mutations/delete-menu";
import type { EnumKey, MenuItemType as MenuItemTypeEnum } from "@academyos/enums";

export type MenuItemType = EnumKey<typeof MenuItemTypeEnum>;

export type MenuNode = {
  id: string;
  title: string;
  type: MenuItemType;
  value: string | null;
  newTab: boolean;
  children?: MenuNode[];
};

export type Menu = {
  _id: string;
  scid: string;
  title: string;
  handle: string;
  updatedAt?: string;
  items: MenuNode[];
};

export type MenuTargets = {
  pages: { key: string; title: string; slug: string }[];
  courses: { _id: string; title: string; slug: string; status: string }[];
};

export function useMenus() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-menus", subdomain],
    queryFn: () => fetchQuery<{ platformMenus: { menus: Menu[] } }>({ query: PLATFORM_MENUS }).then((data) => data.platformMenus.menus),
  });
}

export function useMenuTargets() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["menu-targets", subdomain],
    queryFn: () =>
      fetchQuery<{
        themePages: { data: { key: string; title: string; slug: string; kind: string }[] };
        platformCourses: { data: MenuTargets["courses"] };
      }>({ query: MENU_TARGETS }).then(
        (data): MenuTargets => ({
          pages: data.themePages.data.filter((page) => page.kind !== "group"),
          courses: data.platformCourses.data,
        }),
      ),
  });
}

const toInput = (item: MenuNode): Record<string, unknown> => ({
  id: item.id.startsWith("mi_") ? item.id : null,
  title: item.title,
  type: item.type,
  value: item.value,
  newTab: item.newTab,
});

export function useMenuActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["platform-menus", subdomain] });

  return {
    save: useMutation({
      mutationFn: ({ menu, title, handle, items }: { menu: string | null; title: string; handle: string; items: MenuNode[] }) =>
        fetchQuery<{ saveMenu: { menu: Menu } }>({
          query: SAVE_MENU,
          variables: {
            input: {
              menu,
              title,
              handle,
              items: items.map((item) => ({ ...toInput(item), children: (item.children ?? []).map(toInput) })),
            },
          },
        }).then((data) => data.saveMenu.menu),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (menu: string) => fetchQuery({ query: DELETE_MENU, variables: { menu } }),
      onSuccess,
    }),
  };
}
