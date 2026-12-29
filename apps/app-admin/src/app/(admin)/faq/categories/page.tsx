import type { Metadata } from "next";

import { CategoriesView } from "../_components/categories-view";

export const metadata: Metadata = {
  title: "أقسام الأسئلة",
};

export default function FaqCategoriesPage() {
  return <CategoriesView />;
}
