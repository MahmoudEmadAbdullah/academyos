import { createElement, type ComponentProps } from "react";
import {
  IconAtom,
  IconBackpack,
  IconBook,
  IconBook2,
  IconBrush,
  IconBriefcase,
  IconCalculator,
  IconCamera,
  IconChartBar,
  IconCode,
  IconDna,
  IconFlask,
  IconHeart,
  IconHourglass,
  IconLanguage,
  IconMusic,
  IconPencil,
  IconSchool,
  IconStar,
  IconTarget,
  IconTrophy,
  IconWorld,
  type TablerIcon,
} from "@easy-edu/icons";

export const CATEGORY_ICONS: { key: string; icon: TablerIcon }[] = [
  { key: "book", icon: IconBook },
  { key: "school", icon: IconSchool },
  { key: "backpack", icon: IconBackpack },
  { key: "pencil", icon: IconPencil },
  { key: "calculator", icon: IconCalculator },
  { key: "atom", icon: IconAtom },
  { key: "flask", icon: IconFlask },
  { key: "dna", icon: IconDna },
  { key: "globe", icon: IconWorld },
  { key: "language", icon: IconLanguage },
  { key: "quran", icon: IconBook2 },
  { key: "history", icon: IconHourglass },
  { key: "code", icon: IconCode },
  { key: "chart", icon: IconChartBar },
  { key: "brush", icon: IconBrush },
  { key: "music", icon: IconMusic },
  { key: "camera", icon: IconCamera },
  { key: "briefcase", icon: IconBriefcase },
  { key: "heart", icon: IconHeart },
  { key: "star", icon: IconStar },
  { key: "target", icon: IconTarget },
  { key: "trophy", icon: IconTrophy },
];

const BY_KEY = new Map(CATEGORY_ICONS.map((item) => [item.key, item.icon]));

export const categoryIcon = (key: string | null | undefined): TablerIcon => (key && BY_KEY.get(key)) || IconBook;

export function CategoryIcon({ icon, ...props }: { icon: string | null | undefined } & ComponentProps<TablerIcon>) {
  return createElement(categoryIcon(icon), { "aria-hidden": true, ...props });
}
