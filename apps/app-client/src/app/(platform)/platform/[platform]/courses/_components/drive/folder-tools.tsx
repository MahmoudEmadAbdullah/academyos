"use client";

import { createContext, useContext, useState } from "react";
import { useTranslations } from "next-intl";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConfirm } from "@/components/providers/components/confirm.provider";

import {
  type CategoriesData,
  type CourseCategory,
  buildTree,
  useCategoryActions,
  usePick,
} from "../../_hooks/use-categories";
import { CreateCourseDialog } from "../_custom/create-course-dialog";
import { CatalogSettingsDialog } from "../categories/catalog-settings-dialog";
import { CatalogSetup } from "../categories/catalog-setup";
import { CategoryDialog, type CategoryDialogTarget } from "../categories/category-dialog";
import { SchoolPicker } from "../categories/school-picker";
import { MoveCoursesDialog } from "./move-courses-dialog";

type Tools = {
  data: CategoriesData | undefined;
  editable: boolean;
  labels: { one: string; two: string };
  kind: "SCHOOL" | "OTHER";
  newCourse: (folder: CourseCategory | null) => void;
  newFolder: (parent: string | null) => void;
  editFolder: (category: CourseCategory) => void;
  deleteFolder: (category: CourseCategory) => void;
  toggleHidden: (category: CourseCategory) => void;
  moveFolder: (category: CourseCategory, step: -1 | 1) => void;
  openSettings: () => void;
  openSchool: () => void;
  organize: () => void;
  moveCourses: (ids: string[], onDone?: () => void) => void;
};

const FolderToolsContext = createContext<Tools | null>(null);

export function useFolderTools() {
  const tools = useContext(FolderToolsContext);
  if (!tools) throw new Error("useFolderTools خارج FolderTools");
  return tools;
}

export function FolderTools({
  data,
  editable,
  children,
}: {
  data: CategoriesData | undefined;
  editable: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("categories");
  const pick = usePick();
  const confirm = useConfirm();
  const { save, remove, reorder, applyPreset } = useCategoryActions();

  const [target, setTarget] = useState<CategoryDialogTarget | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [schoolOpen, setSchoolOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [course, setCourse] = useState<{ open: boolean; folder: CourseCategory | null }>({ open: false, folder: null });
  const [moving, setMoving] = useState<{ ids: string[]; onDone?: () => void } | null>(null);

  const categories = data?.categories ?? [];
  const tree = buildTree(categories);
  const roots = tree.map((node) => node.category);
  const labels = data
    ? { one: pick(data.settings.levelOne), two: pick(data.settings.levelTwo) }
    : { one: t("filter.label"), two: t("filter.label") };
  const kind = data?.settings.preset === "SCHOOL" ? "SCHOOL" : "OTHER";

  const closeCategory = () => {
    save.reset();
    setTarget(null);
  };

  const tools: Tools = {
    data,
    editable,
    labels,
    kind,
    newCourse: (folder) => setCourse({ open: true, folder }),
    newFolder: (parent) => setTarget({ mode: "new", parent }),
    editFolder: (category) => setTarget({ mode: "edit", category }),
    deleteFolder: async (category) => {
      const children = categories.filter((item) => item.parent === category._id).length;
      const label = category.parent ? labels.two : labels.one;
      if (children > 0) {
        await confirm({
          title: t("deleteBlockedTitle", { name: category.name }),
          description: t("deleteBlockedHint", { count: children, label: labels.two }),
          confirmLabel: t("understood"),
        });
        return;
      }
      const ok = await confirm({
        title: t("deleteTitle", { name: category.name, label }),
        description: t("deleteHint", { count: category.courses }),
        confirmLabel: t("delete"),
        destructive: true,
      });
      if (ok) remove.mutate(category._id);
    },
    toggleHidden: (category) =>
      save.mutate({
        id: category._id,
        name: category.name,
        shortName: category.shortName,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        cover: category.cover,
        hidden: !category.hidden,
      }),
    moveFolder: (category, step) => {
      const siblings = category.parent
        ? (tree.find((node) => node.category._id === category.parent)?.children ?? [])
        : roots;
      const ids = siblings.map((item) => item._id);
      const index = ids.indexOf(category._id);
      const next = index + step;
      if (index < 0 || next < 0 || next >= ids.length) return;
      ids.splice(index, 1);
      ids.splice(next, 0, category._id);
      reorder.mutate({ parent: category.parent, ids });
    },
    openSettings: () => setSettingsOpen(true),
    openSchool: () => setSchoolOpen(true),
    organize: () => (data?.settings.chosen ? setTarget({ mode: "new", parent: null }) : setSetupOpen(true)),
    moveCourses: (ids, onDone) => setMoving({ ids, onDone }),
  };

  const editing = target?.mode === "edit" ? target.category : null;
  const parentLocked = Boolean(editing && !editing.parent && categories.some((item) => item.parent === editing._id));

  return (
    <FolderToolsContext.Provider value={tools}>
      {children}

      {editable && (
        <CreateCourseDialog
          open={course.open}
          onOpenChange={(open) => setCourse((current) => ({ ...current, open }))}
          folder={course.folder ? { id: course.folder._id, name: course.folder.name } : null}
        />
      )}

      {editable && data && (
        <>
          <CategoryDialog
            target={target}
            roots={roots}
            parentLocked={parentLocked}
            labels={labels}
            pending={save.isPending}
            error={save.error?.message}
            onClose={closeCategory}
            onSubmit={(input) => save.mutate(input, { onSuccess: closeCategory })}
          />

          <CatalogSettingsDialog open={settingsOpen} settings={data.settings} onClose={() => setSettingsOpen(false)} />

          <Dialog open={schoolOpen} onOpenChange={(next) => !next && setSchoolOpen(false)}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-5xl">
              <DialogHeader>
                <DialogTitle>{t("setup.schoolTitle")}</DialogTitle>
                <DialogDescription>{t("setup.addHint")}</DialogDescription>
              </DialogHeader>
              {schoolOpen && (
                <SchoolPicker
                  existing={categories}
                  pending={applyPreset.isPending}
                  error={applyPreset.error?.message}
                  onCancel={() => setSchoolOpen(false)}
                  onSubmit={(stages) => applyPreset.mutate(stages, { onSuccess: () => setSchoolOpen(false) })}
                />
              )}
            </DialogContent>
          </Dialog>

          <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-5xl">
              <DialogHeader className="sr-only">
                <DialogTitle>{t("setup.title")}</DialogTitle>
              </DialogHeader>
              {setupOpen && (
                <CatalogSetup
                  existing={categories}
                  onTopics={() => {
                    setSetupOpen(false);
                    setTarget({ mode: "new", parent: null });
                  }}
                  onDone={() => setSetupOpen(false)}
                />
              )}
            </DialogContent>
          </Dialog>

          <MoveCoursesDialog
            ids={moving?.ids ?? null}
            data={data}
            labels={labels}
            onClose={() => setMoving(null)}
            onMoved={() => {
              moving?.onDone?.();
              setMoving(null);
            }}
          />
        </>
      )}
    </FolderToolsContext.Provider>
  );
}
