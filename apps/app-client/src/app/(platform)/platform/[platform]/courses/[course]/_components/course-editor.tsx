"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconBook2, IconPlus, IconFolderPlus } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { IconBadge } from "@/components/custom/icon-badge";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useCourseEditor } from "../_hooks/use-course-editor";
import { buildCourseTree, lessonOrder, parseNodeKey, type TreeNode } from "../_utils/course-tree";
import { CourseHero, type EditorTab } from "./course-hero";
import { LessonWorkspace } from "./lesson-workspace";
import { CourseSettings } from "./course-settings";
import { ItemDialog, type ItemDialogMode } from "./item-dialog";
import { LessonPanel } from "./lesson-panel";
import { LessonTabs } from "./lesson-tabs";
import { OutlineTree } from "./outline-tree";
import { PublishDialog } from "./publish-dialog";
import type { EnumKey, LessonKind } from "@academyos/enums";

export function CourseEditor({ courseId }: { courseId: string }) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");
  const router = useRouter();
  const confirm = useConfirm();
  const { platform, subdomain, can } = usePlatform();
  const editable = can("PLATFORM_COURSES_WRITE");

  const editor = useCourseEditor(courseId);
  const outline = editor.outline.data;

  const [dialog, setDialog] = useState<ItemDialogMode | null>(null);

  const pathname = usePathname();
  const params = useSearchParams();
  const tab: EditorTab = params.get("tab") === "settings" ? "settings" : "curriculum";
  const selected = params.get("lesson");
  const navigate = (next: { tab?: string | null; lesson?: string | null }) => {
    const query = new URLSearchParams(params.toString());
    if ("tab" in next) {
      if (next.tab) query.set("tab", next.tab);
      else query.delete("tab");
    }
    if ("lesson" in next) {
      query.delete("tab");
      if (next.lesson) query.set("lesson", next.lesson);
      else query.delete("lesson");
    }
    const search = query.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };
  const setSelected = (lessonId: string | null) => navigate({ lesson: lessonId });

  const tree = useMemo(() => (outline ? buildCourseTree(outline) : []), [outline]);
  const order = useMemo(() => lessonOrder(tree), [tree]);
  const numbers = useMemo(() => new Map(order.map((id, index) => [id, index + 1])), [order]);

  const treeMutations = [
    editor.createSection,
    editor.renameSection,
    editor.deleteSection,
    editor.createLesson,
    editor.deleteLesson,
    editor.moveItem,
    editor.reorderItems,
  ];
  const treeError = treeMutations.find((mutation) => mutation.error)?.error?.message;
  const treeBusy = treeMutations.some((mutation) => mutation.isPending);

  if (editor.outline.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!outline) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-16 text-center">
        <p className="text-sm text-muted-foreground">{editor.outline.error?.message ?? t("loadError")}</p>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={platformHref(subdomain, "/courses")} />}>
          {t("back")}
        </Button>
      </div>
    );
  }

  const { course, sections, lessons } = outline;
  const lesson = lessons.find((row) => row._id === selected) ?? lessons.find((row) => row._id === order[0]);
  const position = lesson ? order.indexOf(lesson._id) : -1;
  const previous = position > 0 ? order[position - 1] : null;
  const following = position >= 0 && position < order.length - 1 ? order[position + 1] : null;
  const published = course.status === "PUBLISHED";

  const submitDialog = ({ title, kind }: { title: string; kind: EnumKey<typeof LessonKind> }) => {
    if (!dialog) return;
    const close = { onSuccess: () => setDialog(null) };

    if (dialog.kind === "lesson") {
      editor.createLesson.mutate(
        { input: { course: courseId, title, kind, ...(dialog.parent ? { section: dialog.parent } : {}) } },
        {
          onSuccess: (next) => {
            setDialog(null);
            const created = next.lessons
              .filter((row) => (row.section ?? null) === dialog.parent)
              .sort((a, b) => b.position - a.position)[0];
            if (created) setSelected(created._id);
          },
        },
      );
    } else if (dialog.kind === "section") {
      editor.createSection.mutate(
        { input: { course: courseId, title, ...(dialog.parent ? { parent: dialog.parent } : {}) } },
        close,
      );
    } else {
      editor.renameSection.mutate({ section: dialog.section, title }, close);
    }
  };

  const remove = async (node: TreeNode) => {
    const ok = await confirm({
      title: t("delete"),
      description: node.type === "SECTION" ? t("deleteSectionConfirm") : t("deleteLessonConfirm"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (!ok) return;

    if (node.type === "SECTION") editor.deleteSection.mutate({ section: node.section._id });
    else {
      editor.deleteLesson.mutate({ lesson: node.lesson._id });
      if (selected === node.lesson._id) setSelected(null);
    }
  };

  const removeCourse = async () => {
    const ok = await confirm({
      title: t("deleteCourse"),
      description: t("deleteCourseConfirm"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (!ok) return;
    editor.deleteCourse.mutate(undefined, {
      onSuccess: () => router.push(platformHref(subdomain, "/courses")),
    });
  };

  return (
    <div className="space-y-5">
      <CourseHero
        course={course}
        lessons={lessons}
        sections={sections.length}
        backHref={platformHref(subdomain, course.categories?.length ? `/courses?category=${course.categories[0]}` : "/courses")}
        storeHref={published ? `${platform.url}/courses/${course.slug}` : null}
        tab={tab}
        onTab={(next) => navigate({ tab: next === "curriculum" ? null : next })}
        publish={
          editable ? (
            <PublishDialog
              course={course}
              lessons={lessons}
              pending={editor.publishCourse.isPending}
              error={editor.publishCourse.error?.message}
              onPublish={(publish) => editor.publishCourse.mutate(publish)}
            />
          ) : null
        }
      />

      {editor.publishCourse.error && (
        <Alert variant="destructive">
          <AlertDescription>{editor.publishCourse.error.message}</AlertDescription>
        </Alert>
      )}

      {tab === "settings" ? (
        <CourseSettings
          key={course.updatedAt ?? course._id}
          course={course}
          editable={editable}
          saving={editor.updateCourse.isPending}
          error={editor.updateCourse.error?.message}
          onSave={(update) => editor.updateCourse.mutate(update)}
          onDelete={removeCourse}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
          <aside className="rounded-2xl border bg-card lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:flex-col">
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <h2 className="font-semibold">{e("curriculum")}</h2>
              <span className="text-xs text-muted-foreground">{t("lessons", { count: lessons.length })}</span>
            </div>
            <div className={cn("min-h-0 flex-1 space-y-3 overflow-y-auto p-3 transition-opacity", treeBusy && "opacity-70")}>
              {treeError && (
                <Alert variant="destructive">
                  <AlertDescription>{treeError}</AlertDescription>
                </Alert>
              )}
              {tree.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">{t("emptyOutline")}</p>
              ) : (
                <OutlineTree
                  nodes={tree}
                  sections={sections}
                  selectedLesson={lesson?._id ?? null}
                  numbers={numbers}
                  editable={editable}
                  actions={{
                    selectLesson: (id) => navigate({ lesson: id }),
                    reorder: (parent, keys) =>
                      editor.reorderItems.mutate({
                        input: { course: courseId, parent, items: keys.map(parseNodeKey) },
                      }),
                    addLesson: (parent) => setDialog({ kind: "lesson", parent }),
                    addSection: (parent) => setDialog({ kind: "section", parent }),
                    rename: (section) => setDialog({ kind: "rename", section: section._id, title: section.title }),
                    remove,
                    move: (node, target) =>
                      editor.moveItem.mutate({
                        input: {
                          item: parseNodeKey(node.id),
                          target,
                        },
                      }),
                  }}
                />
              )}
            </div>
            {editable && (
              <div className="grid grid-cols-2 gap-2 border-t p-3">
                <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "lesson", parent: null })}>
                  <IconPlus data-icon="inline-start" />
                  {e("newLesson")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "section", parent: null })}>
                  <IconFolderPlus data-icon="inline-start" />
                  {e("newSection")}
                </Button>
              </div>
            )}
          </aside>

          <div className="min-w-0">
            {lesson ? (
              <LessonWorkspace
                key={lesson._id}
                lesson={lesson}
                number={order.indexOf(lesson._id) + 1}
                total={order.length}
                editable={editable}
                onPrev={previous ? () => navigate({ lesson: previous }) : null}
                onNext={following ? () => navigate({ lesson: following }) : null}
                onDelete={() => remove({ id: `LESSON:${lesson._id}`, type: "LESSON", lesson })}
              >
                <LessonTabs lesson={lesson} courseId={course._id}>
                  <LessonPanel
                    key={`${lesson._id}:${lesson.title}:${lesson.body ?? ""}`}
                    lesson={lesson}
                    editable={editable}
                    saving={editor.updateLesson.isPending}
                    error={editor.updateLesson.error?.message}
                    onSave={(update) => editor.updateLesson.mutate({ lesson: lesson._id, ...update })}
                  />
                </LessonTabs>
              </LessonWorkspace>
            ) : (
              <section className="flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-14 text-center">
                <IconBadge icon={IconBook2} size="lg" />
                <div className="space-y-1">
                  <h2 className="font-semibold">{e("startTitle")}</h2>
                  <p className="max-w-md text-sm text-muted-foreground">{e("startHint")}</p>
                </div>
                {editable && (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button onClick={() => setDialog({ kind: "lesson", parent: null })}>
                      <IconPlus data-icon="inline-start" />
                      {e("newLesson")}
                    </Button>
                    <Button variant="outline" onClick={() => setDialog({ kind: "section", parent: null })}>
                      <IconFolderPlus data-icon="inline-start" />
                      {e("newSection")}
                    </Button>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      <ItemDialog
        mode={dialog}
        pending={editor.createLesson.isPending || editor.createSection.isPending || editor.renameSection.isPending}
        error={(editor.createLesson.error ?? editor.createSection.error ?? editor.renameSection.error)?.message}
        onClose={() => setDialog(null)}
        onSubmit={submitDialog}
      />
    </div>
  );
}
