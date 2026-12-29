"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconFolders, IconSearch, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import type { Course, CourseStatus } from "@/lib/types/platforms";

import { usePlatformCourses } from "../_hooks/use-platform-courses";
import { type CategoriesData, type CourseCategory, buildTree, useCourseCategories, useMoveCourses } from "../_hooks/use-categories";
import { CourseCard } from "./_custom/course-card";
import { CoursesEmpty } from "./_custom/courses-empty";
import { CreateCourseDialog } from "./_custom/create-course-dialog";
import { DrivePath, FolderCard, NewCourseCard, NewMenu, RecentCourses, SectionTitle } from "./drive/drive-parts";
import { FolderTools, useFolderTools } from "./drive/folder-tools";

type StatusFilter = CourseStatus | "ALL";

const ORGANIZE_HINT_FROM = 8;
const ORGANIZE_HINT_KEY = (subdomain: string) => `academyos:courses-organize-hint:${subdomain}`;
const EMPTY = new Set<string>();
const subscribeNever = () => () => {};

export function CoursesView() {
  const categories = useCourseCategories();
  const { can, scoped } = usePlatform();
  const editable = can("PLATFORM_COURSES_WRITE") && !scoped;
  const data = scoped ? undefined : categories.data;

  if (!scoped && categories.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-full max-w-md rounded-lg" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <FolderTools data={data} editable={editable}>
      {data && data.categories.length > 0 ? <CourseDrive data={data} /> : <FlatCourses />}
    </FolderTools>
  );
}

function FlatCourses() {
  const t = useTranslations("courses");
  const td = useTranslations("coursesDrive");
  const tools = useFolderTools();
  const { subdomain, can } = usePlatform();
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [closedNow, setClosedNow] = useState(false);
  const storedClosed = useSyncExternalStore(
    subscribeNever,
    () => window.localStorage.getItem(ORGANIZE_HINT_KEY(subdomain)) === "1",
    () => true,
  );
  const hintClosed = closedNow || storedClosed;

  const query = usePlatformCourses({
    status: status === "ALL" ? undefined : status,
    search: search.trim() || undefined,
    limit: 100,
  });
  const rows = query.data?.data ?? [];
  const filtering = status !== "ALL" || Boolean(search.trim());
  const total = tools.data?.totalCourses ?? 0;
  const showHint = tools.editable && tools.data && !tools.data.settings.chosen && total >= ORGANIZE_HINT_FROM && !hintClosed;

  const closeHint = () => {
    window.localStorage.setItem(ORGANIZE_HINT_KEY(subdomain), "1");
    setClosedNow(true);
  };

  return (
    <div className="space-y-4">
      {showHint && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3">
          <IconFolders className="size-6 shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0 flex-1 basis-60 space-y-0.5">
            <p className="text-sm font-medium">{td("hint.title")}</p>
            <p className="text-xs text-muted-foreground">{td("hint.body")}</p>
          </div>
          <Button size="sm" variant="outline" onClick={tools.organize}>
            {td("organize")}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={td("hint.close")} onClick={closeHint}>
            <IconX />
          </Button>
        </div>
      )}

      <Toolbar status={status} onStatus={setStatus} search={search} onSearch={setSearch}>
        {tools.editable ? (
          <div className="ms-auto">
            {tools.data ? <NewMenu folder={null} organized={false} /> : <CreateCourseDialog />}
          </div>
        ) : (
          !can("PLATFORM_COURSES_WRITE") && <p className="ms-auto text-xs text-muted-foreground">{t("readOnly")}</p>
        )}
      </Toolbar>

      <CourseList
        query={query}
        rows={rows}
        filtering={filtering}
        onClear={() => {
          setStatus("ALL");
          setSearch("");
        }}
        emptyEditable={tools.editable}
        render={(course) => <CourseCard key={course._id} course={course} />}
      />
    </div>
  );
}

function CourseDrive({ data }: { data: CategoriesData }) {
  const t = useTranslations("coursesDrive");
  const tools = useFolderTools();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const move = useMoveCourses();

  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<{ key: string; ids: Set<string> }>({ key: "", ids: new Set() });

  const tree = useMemo(() => buildTree(data.categories), [data.categories]);
  const byId = useMemo(() => new Map(data.categories.map((item) => [item._id, item])), [data.categories]);

  const param = params.get("category");
  const folder = param ? (byId.get(param) ?? null) : null;
  const stage = folder ? (folder.parent ? (byId.get(folder.parent) ?? null) : folder) : null;
  const level: "root" | "stage" | "grade" = !folder ? "root" : folder.parent ? "grade" : "stage";
  const trail = [stage, level === "grade" ? folder : null].filter((item): item is CourseCategory => Boolean(item));
  const siblings = level === "grade" ? (tree.find((node) => node.category._id === stage?._id)?.children ?? []) : tree.map((node) => node.category);
  const subFolders = level === "root" ? tree : level === "stage" ? (tree.find((node) => node.category._id === folder?._id)?.children ?? []).map((category) => ({ category, children: [] })) : [];

  const searching = Boolean(search.trim());
  const statusValue = status === "ALL" ? undefined : status;

  const listing = usePlatformCourses({
    status: statusValue,
    search: search.trim() || undefined,
    limit: 100,
    ...(searching ? {} : level === "root" ? { category: "none" } : { category: folder!._id, exact: level === "stage" }),
  });
  const recent = usePlatformCourses({ recent: true, limit: 3, enabled: level === "root" && !searching && status === "ALL" });

  const selectionKey = `${param ?? ""}|${status}|${search}`;
  const selected = selection.key === selectionKey ? selection.ids : EMPTY;
  const setSelected = (update: Set<string> | ((current: Set<string>) => Set<string>)) =>
    setSelection((current) => {
      const base = current.key === selectionKey ? current.ids : EMPTY;
      return { key: selectionKey, ids: typeof update === "function" ? update(base) : update };
    });

  const go = (id: string | null) => {
    setSearch("");
    router.push(id ? `${pathname}?category=${id}` : pathname);
  };

  const dropTo = (ids: string[], target: string | null) => {
    move.mutate({ courses: ids, categories: target ? [target] : [] }, { onSuccess: () => setSelected(new Set()) });
  };

  const locate = (course: Course) => {
    const item = course.categories?.length ? byId.get(course.categories[0]) : undefined;
    if (!item) return null;
    const parent = item.parent ? byId.get(item.parent) : undefined;
    const name = item.shortName || item.name;
    return parent ? `${parent.shortName || parent.name} / ${name}` : name;
  };

  const badgeOf = (course: Course): { text: string; more: number } | null => {
    const ids = course.categories ?? [];
    if (searching) {
      const text = locate(course);
      return { text: text ?? t("noFolder"), more: Math.max(ids.length - 1, 0) };
    }
    if (level === "grade" && folder && !ids.includes(folder._id) && stage) return { text: t("fromStage", { name: stage.name }), more: 0 };
    return null;
  };

  const rows = listing.data?.data ?? [];
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const card = (course: Course) => (
    <CourseCard
      key={course._id}
      course={course}
      category={badgeOf(course)}
      {...(tools.editable
        ? {
            selected: selected.has(course._id),
            selecting: selected.size > 0,
            onSelect: () => toggle(course._id),
            drag: () => (selected.has(course._id) ? [...selected] : [course._id]),
          }
        : {})}
    />
  );

  const showRecent = level === "root" && !searching && status === "ALL" && (recent.data?.data.length ?? 0) > 0 && data.totalCourses > 6;
  const looseTitle =
    level === "root"
      ? t("loose", { count: data.uncategorized })
      : level === "stage" && subFolders.length > 0
        ? t("stageWide", { name: folder!.name })
        : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        {level !== "root" && (
          <DrivePath trail={trail} siblings={siblings} onOpen={go} onDropCourses={dropTo} />
        )}
        {tools.editable && (
          <div className="ms-auto">
            <NewMenu folder={folder} organized />
          </div>
        )}
      </div>

      {move.error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {move.error.message}
        </p>
      )}

      <Toolbar
        status={status}
        onStatus={setStatus}
        search={search}
        onSearch={setSearch}
        placeholder={t("searchAll")}
      />

      {!searching && showRecent && <RecentCourses courses={recent.data!.data} locate={locate} />}

      {!searching && subFolders.length > 0 && (
        <section className="space-y-2">
          <SectionTitle>
            {t(`folders.${level === "root" ? "roots" : "children"}.${tools.kind}`, { count: subFolders.length })}
          </SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {subFolders.map((node, index) => (
              <FolderCard
                key={node.category._id}
                category={node.category}
                subfolders={node.children}
                first={index === 0}
                last={index === subFolders.length - 1}
                onOpen={go}
                onDropCourses={(ids) => dropTo(ids, node.category._id)}
              />
            ))}
          </div>
        </section>
      )}

      {searching || level !== "root" || data.uncategorized > 0 || status !== "ALL" ? (
        <section className="space-y-2">
          {searching ? (
            <SectionTitle>{t("results")}</SectionTitle>
          ) : (
            looseTitle && (
              <SectionTitle hint={level === "root" && tools.editable && data.uncategorized > 0 ? t("looseHint") : undefined}>
                {looseTitle}
              </SectionTitle>
            )
          )}
          <CourseList
            query={listing}
            rows={rows}
            filtering={searching || status !== "ALL"}
            onClear={() => {
              setStatus("ALL");
              setSearch("");
            }}
            leading={tools.editable && !searching && level !== "root" ? <NewCourseCard folder={folder} /> : null}
            empty={!searching && level !== "root" && status === "ALL" ? t(subFolders.length > 0 ? "stageEmpty" : "folderEmpty") : undefined}
            render={card}
          />
        </section>
      ) : null}

      {selected.size > 0 && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-background shadow-lg">
          <span className="text-sm font-medium">{t("selected", { count: selected.size })}</span>
          <span className="flex-1" />
          <Button size="sm" variant="secondary" onClick={() => tools.moveCourses([...selected], () => setSelected(new Set()))}>
            {t("moveTo")}
          </Button>
          <Button size="sm" variant="ghost" className="text-background hover:bg-background/10 hover:text-background" onClick={() => setSelected(new Set())}>
            {t("cancel")}
          </Button>
        </div>
      )}
    </div>
  );
}

function Toolbar({
  status,
  onStatus,
  search,
  onSearch,
  placeholder,
  children,
}: {
  status: StatusFilter;
  onStatus: (value: StatusFilter) => void;
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("courses");
  const tabs: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: t("filterAll") },
    { value: "PUBLISHED", label: t("filterPublished") },
    { value: "DRAFT", label: t("filterDraft") },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-lg border p-0.5" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={status === tab.value}
            onClick={() => onStatus(tab.value)}
            className={cn(
              "rounded-md px-3 py-1 text-sm transition-colors",
              status === tab.value ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative min-w-48 flex-1 sm:max-w-xs">
        <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={placeholder ?? t("searchPlaceholder")}
          className="ps-8"
        />
      </div>

      {children}
    </div>
  );
}

function CourseList({
  query,
  rows,
  filtering,
  onClear,
  render,
  leading,
  empty,
  emptyEditable = false,
}: {
  query: ReturnType<typeof usePlatformCourses>;
  rows: Course[];
  filtering: boolean;
  onClear: () => void;
  render: (course: Course) => React.ReactNode;
  leading?: React.ReactNode;
  empty?: string;
  emptyEditable?: boolean;
}) {
  const t = useTranslations("courses");

  if (query.isPending) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-xl" />
        ))}
      </div>
    );
  }
  if (query.error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (rows.length === 0 && !(leading && !filtering)) {
    return <CoursesEmpty filtering={filtering} editable={emptyEditable} onClear={onClear} />;
  }

  return (
    <div className={cn("grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3", query.isFetching && "opacity-70")}>
      {!filtering && leading}
      {rows.map(render)}
      {rows.length === 0 && empty && (
        <p className="flex items-center rounded-xl border border-dashed px-4 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}
