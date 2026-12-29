"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  IconPlus,
  IconAdjustmentsHorizontal,
} from "@easy-edu/icons";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { SectionToolbar } from "./section-toolbar";
import { WidgetLibrary } from "./widget-library";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useEditHistory } from "../_hooks/use-edit-history";
import { usePreviewBridge } from "../_hooks/use-preview-bridge";
import {
  useAddBlock,
  useAddSection,
  useDiscardThemeChanges,
  usePublishTheme,
  useRemoveBlock,
  useRemoveSection,
  useReorderBlocks,
  useReorderSections,
  useThemeEditor,
  useThemePreviewLink,
  useToggleSection,
  useUpdateBlock,
  useUpdateSection,
  useUpdateThemeSettings,
  REORDER_SECTIONS_KEY,
} from "../_hooks/use-theme-editor";
import type { PageSection, ThemePage, WidgetZone } from "@/lib/types/platforms";

import { BrandLockup } from "@academyos/frontend-shared/components/custom/logo";
import { platformHref } from "@/lib/utils/platform-path";
import { BuilderTopbar } from "./builder-topbar";
import { WidgetIcon } from "./widget-icon";
import { ErrorStrip } from "./error-strip";
import type { Device } from "../_utils/devices";
import { Inspector } from "./inspector";
import { PreviewCanvas } from "./preview-canvas";
import { SectionTree } from "./section-tree";
import { ThemeSettingsPanel } from "./theme-settings-panel";
import { useLatestBlogSlug } from "../_hooks/use-builder-blog";

type Rail = "components" | "add" | "settings";

export function BuilderShell() {
  const t = useTranslations("theme");
  const { platform } = usePlatform();
  const confirm = useConfirm();
  const editor = useThemeEditor();

  const frame = useRef<HTMLIFrameElement>(null);
  const [pageKey, setPageKey] = useState<string | null>(null);
  const [trail, setTrail] = useState<{ past: string[]; future: string[] }>({ past: [], future: [] });
  const [rail, setRail] = useState<Rail>("components");
  const [wide, setWide] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const refocus = useCallback(() => setFocusNonce((nonce) => nonce + 1), []);

  const openSection = useCallback(
    (sectionId: string | null, blockId: string | null = null) => {
      setSelectedId(sectionId);
      setSelectedBlockId(blockId);
      refocus();
    },
    [refocus],
  );

  const pages = useMemo(() => editor.data?.pages ?? [], [editor.data]);
  const contentPages = useMemo(() => pages.filter((item) => item.kind !== "group"), [pages]);
  const page =
    contentPages.find((item) => item.key === pageKey) ??
    contentPages.find((item) => item.key === HOME_PAGE) ??
    contentPages[0];

  const tree = useMemo<TreeGroup[]>(() => {
    const groupsOrder = editor.data?.groupsOrder;
    const order = groupsOrder?.length ? groupsOrder : [MAIN_GROUP];
    return order.flatMap((key): TreeGroup[] => {
      if (key === MAIN_GROUP) return page ? [{ key, page, main: true }] : [];
      const group = pages.find((item) => item.key === key && item.kind === "group");
      return group ? [{ key, page: group, main: false }] : [];
    });
  }, [editor.data, pages, page]);

  const latestPost = useLatestBlogSlug(page?.kind === "template" && page.key === "article");
  const preview = useThemePreviewLink(previewPath(page, latestPost));

  const previewUrl = preview.data?.url ?? null;
  const previewOrigin = previewUrl ? safeOrigin(previewUrl) : null;

  const bridge = usePreviewBridge(frame, previewOrigin, {
    onSelect: (id, blockId) => {
      openSection(id, blockId ?? null);
      setRail("components");
      setWide(false);
    },
    onHover: setHoveredId,
    onNavigate: () => {},
    onInsert: (sectionId, after) => {
      const group = tree.find((item) => item.page.sections.some((section) => section.id === sectionId));
      if (!group?.page.allowAdd) return;

      const index = group.page.sections.findIndex((section) => section.id === sectionId);
      setInsert({ page: group.page.key, index: index + (after ? 1 : 0) });
      openSection(null);
      setRail("add");
      setWide(false);
    },
  });

  const addSection = useAddSection();
  const [insert, setInsert] = useState<{ page: string; index: number | null } | null>(null);
  const updateSection = useUpdateSection();
  const toggleSection = useToggleSection();
  const reorderSections = useReorderSections();
  const removeSection = useRemoveSection();
  const reorderBlocks = useReorderBlocks();
  const addBlock = useAddBlock();
  const updateBlock = useUpdateBlock();
  const removeBlock = useRemoveBlock();
  const publish = usePublishTheme();
  const discard = useDiscardThemeChanges();
  const themeSettings = useUpdateThemeSettings();

  const history = useEditHistory();
  const { undo: undoEdit, redo: redoEdit } = history;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key?.toLowerCase() ?? "";
      if (key !== "z" && key !== "y") return;

      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

      event.preventDefault();
      if (key === "y" || event.shiftKey) redoEdit();
      else undoEdit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undoEdit, redoEdit]);

  const mutations = [
    addSection,
    updateSection,
    toggleSection,
    reorderSections,
    removeSection,
    addBlock,
    updateBlock,
    removeBlock,
    reorderBlocks,
    themeSettings,
    publish,
    discard,
  ];

  const [dismissed, setDismissed] = useState<string | null>(null);
  const failure = mutations.find((mutation) => mutation.error)?.error ?? null;
  const failureMessage = failure?.message ?? null;
  const visibleError = failureMessage === dismissed ? null : failureMessage;

  const catalog = useMemo(() => editor.data?.widgetCatalog ?? [], [editor.data]);

  const owner = tree.find((group) => group.page.sections.some((section) => section.id === selectedId)) ?? null;
  const ownerSections = owner?.page.sections ?? [];
  const selected = ownerSections.find((section) => section.id === selectedId) ?? null;
  const selectedBlock =
    selected?.blocks.find((block) => block.id === selectedBlockId) ?? null;
  const selectedWidget = selected
    ? catalog.find((widget) => widget.key === selected.widget)
    : undefined;
  const selectedIndex = selected ? ownerSections.indexOf(selected) : -1;
  const selectedLabel = selectedBlock
    ? (selectedWidget?.blockSchemas?.[selectedBlock.type]?.name ?? selectedBlock.type)
    : (selectedWidget?.name ?? selected?.widget);

  const target = tree.find((group) => group.page.key === insert?.page) ?? tree.find((group) => group.main) ?? null;

  const busy =
    editor.isFetching ||
    addSection.isPending ||
    updateSection.isPending ||
    toggleSection.isPending ||
    reorderSections.isPending ||
    removeSection.isPending ||
    addBlock.isPending ||
    updateBlock.isPending ||
    removeBlock.isPending ||
    reorderBlocks.isPending;

  const {
    ready: previewReady,
    alive: previewAlive,
    refresh: refreshPreview,
    highlight,
    hover,
    reorder: reorderPreview,
    reorderBlocks: reorderBlocksPreview,
    tokens: previewTokens,
    setVisibility: setPreviewVisibility,
    focus: focusPreview,
    reset: resetPreview,
  } = bridge;

  useEffect(() => {
    resetPreview();
  }, [previewUrl, resetPreview]);

  const removeSelectedSection = async () => {
    if (!owner || !selected) return;

    const ok = await confirm({
      title: t("remove"),
      description: t("removeConfirm"),
      confirmLabel: t("remove"),
      destructive: true,
    });
    if (!ok) return;

    history.clear();
    removeSection.mutate({ page: owner.page.key, section: selected.id });
    closeInspector();
  };

  const removeSelectedBlock = async (block: string) => {
    if (!owner || !selected) return;

    const ok = await confirm({
      title: t("remove"),
      description: t("removeBlockConfirm"),
      confirmLabel: t("remove"),
      destructive: true,
    });
    if (!ok) return;

    history.clear();
    removeBlock.mutate({ page: owner.page.key, section: selected.id, block });
    setSelectedBlockId(null);
  };

  const removeSectionFromTree = async (pageKeyOf: string, section: PageSection) => {
    const ok = await confirm({
      title: t("remove"),
      description: t("removeConfirm"),
      confirmLabel: t("remove"),
      destructive: true,
    });
    if (!ok) return;
    history.clear();
    removeSection.mutate({ page: pageKeyOf, section: section.id });
    if (selectedId === section.id) closeInspector();
  };

  const removeBlockFromTree = async (pageKeyOf: string, sectionId: string, blockId: string) => {
    const ok = await confirm({
      title: t("remove"),
      description: t("removeBlockConfirm"),
      confirmLabel: t("remove"),
      destructive: true,
    });
    if (!ok) return;
    history.clear();
    removeBlock.mutate({ page: pageKeyOf, section: sectionId, block: blockId });
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const moveSelected = (delta: number) => {
    if (!owner || selectedIndex < 0 || !owner.page.allowReorder) return;

    const target = selectedIndex + delta;
    if (target < 0 || target >= ownerSections.length) return;

    const ids = ownerSections.map((section) => section.id);
    const movedId = ids[selectedIndex];
    [ids[selectedIndex], ids[target]] = [ids[target], ids[selectedIndex]];

    reorderPreview(ids, movedId);
    reorderSections.mutate({ page: owner.page.key, sections: ids });
    {
      const pageOf = owner.page.key;
      const before = ownerSections.map((section) => section.id);
      const go = (order: string[]) => () => {
        reorderPreview(order);
        reorderSections.mutate({ page: pageOf, sections: order });
      };
      history.record({ undo: go(before), redo: go(ids) });
    }
    refocus();
  };

  const pending = useIsMutating();

  const wasPending = useRef(false);

  const queryClient = useQueryClient();
  const needsRefresh = useRef(false);
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        const reorder = event.mutation?.options.mutationKey?.[0] === REORDER_SECTIONS_KEY;
        if (event.type === "added" && !reorder) needsRefresh.current = true;
        if (event.type === "updated" && event.mutation.state.status === "error") needsRefresh.current = true;
      }),
    [queryClient],
  );

  useEffect(() => {
    if (pending > 0) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current) return;
    wasPending.current = false;
    if (!needsRefresh.current) return;
    needsRefresh.current = false;

    const timer = setTimeout(() => {
      if (previewAlive) {
        refreshPreview();
        return;
      }

      const iframe = frame.current;
      if (!iframe || !previewUrl) return;

      resetPreview();
      iframe.src = `${previewUrl}&_r=${Date.now()}`;
    }, 120);

    return () => clearTimeout(timer);
  }, [pending, previewAlive, refreshPreview, resetPreview, previewUrl]);

  useEffect(() => {
    if (previewReady) highlight(selectedId, selectedBlockId, selectedLabel);
  }, [selectedId, selectedBlockId, selectedLabel, focusNonce, previewReady, highlight]);

  useEffect(() => {
    if (previewReady) hover(hoveredId);
  }, [hoveredId, previewReady, hover]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      openSection(null);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSection]);

  const closeInspector = () => openSection(null);

  const railTabs = [
    { id: "components" as const, labelKey: "components", Icon: MonoWidgetIcon },
    { id: "add" as const, labelKey: "addTab", Icon: IconPlus },
    { id: "settings" as const, labelKey: "themeSettings", Icon: IconAdjustmentsHorizontal },
  ];

  if (editor.isPending) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="min-h-0 flex-1 rounded-xl" />
      </div>
    );
  }

  if (editor.isError || !editor.data) {
    return (
      <div className="grid flex-1 place-items-center p-6">
        <p className="text-sm text-destructive">{t("loadError")}</p>
      </div>
    );
  }

  const inspecting = Boolean(selected) && rail === "components";

  const run = (redo: () => void, undo: () => void) => {
    redo();
    history.record({ undo, redo });
  };

  const setVisibility = (pageOf: string, section: PageSection) => {
    const go = (visible: boolean) => () => {
      setPreviewVisibility(section.id, visible);
      toggleSection.mutate({ page: pageOf, section: section.id, visible });
    };
    run(go(!section.visible), go(section.visible));
  };

  const commitOrder = (pageOf: string, before: string[], after: string[]) => {
    const go = (ids: string[]) => () => {
      reorderPreview(ids);
      reorderSections.mutate({ page: pageOf, sections: ids });
    };
    reorderSections.mutate({ page: pageOf, sections: after });
    history.record({ undo: go(before), redo: go(after) });
  };

  const commitBlockOrder = (pageOf: string, section: string, before: string[], after: string[]) => {
    const go = (ids: string[]) => () => {
      reorderBlocksPreview(section, ids);
      reorderBlocks.mutate({ page: pageOf, section, blocks: ids });
    };
    reorderBlocks.mutate({ page: pageOf, section, blocks: after });
    history.record({ undo: go(before), redo: go(after) });
  };

  const openPage = (key: string) => {
    setPageKey(key);
    closeInspector();
  };
  const visitPage = (key: string) => {
    if (!page || key === page.key) return;
    setTrail((current) => ({ past: [...current.past, page.key], future: [] }));
    openPage(key);
  };
  const stepBack = () => {
    const previous = trail.past[trail.past.length - 1];
    if (!page || !previous) return;
    setTrail({ past: trail.past.slice(0, -1), future: [page.key, ...trail.future] });
    openPage(previous);
  };
  const stepForward = () => {
    const [next, ...rest] = trail.future;
    if (!page || !next) return;
    setTrail({ past: [...trail.past, page.key], future: rest });
    openPage(next);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0">
        <Link
          href={platformHref(platform.subdomain)}
          aria-label={t("backToDashboard")}
          title={t("backToDashboard")}
          className="flex h-[72px] w-[164px] shrink-0 items-center justify-center border-b border-e border-[color-mix(in_oklch,var(--line)_55%,transparent)] bg-card transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
        >
          <BrandLockup className="gap-2.5 text-[13.5px]" markClassName="size-[31px]" />
        </Link>
        <div className="min-w-0 flex-1">
      <BuilderTopbar
        platformName={platform.name}
        subdomain={platform.subdomain}
        pages={contentPages}
        activePage={page?.key}
        device={device}
        live={editor.data.platformTheme.isActive}
        wide={wide}
        onWide={setWide}
        dirty={editor.data.hasUnpublishedChanges}
        saving={busy}
        publishing={publish.isPending}
        discarding={discard.isPending}
        previewUrl={previewUrl}
        onPage={visitPage}
        onDevice={setDevice}
        canUndo={history.canUndo && !busy}
        canRedo={history.canRedo && !busy}
        onUndo={history.undo}
        onRedo={history.redo}
        onPublish={() => {
          history.clear();
          publish.mutate();
        }}
        onDiscard={async () => {
          const ok = await confirm({
            title: t("discard"),
            description: t("discardConfirm"),
            confirmLabel: t("discard"),
            destructive: true,
          });
          if (!ok) return;
          history.clear();
          discard.mutate();
        }}
      />
        </div>
      </div>

      <ErrorStrip message={visibleError} onDismiss={() => setDismissed(failureMessage)} />

      <div className="flex min-h-0 flex-1">
        <nav className={cn("flex w-16 shrink-0 flex-col border-e bg-card", SOFT_LINES, wide && "hidden")}>
          <div className="flex flex-col gap-1 py-2">
            {railTabs.map(({ id, labelKey, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRail(id);
                  if (id === "add") setInsert(null);
                  if (id !== "components") closeInspector();
                }}
                aria-pressed={rail === id}
                className={cn(
                  "relative mx-1.5 grid gap-1 rounded-xl py-2 text-[10.5px] font-medium transition-colors",
                  rail === id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {rail === id && <span aria-hidden="true" className="absolute inset-y-2 -start-1.5 w-[3px] rounded-e-full bg-primary" />}
                <Icon className="mx-auto size-[17px]" />
                {t(labelKey)}
              </button>
            ))}
          </div>
        </nav>

        <aside className={cn("flex w-[340px] shrink-0 flex-col border-e bg-card shadow-[1px_0_0_0_var(--border)]", SOFT_LINES, wide && "hidden")}>
          {inspecting && selected && owner ? (
            <Inspector
              section={selected}
              widget={selectedWidget}
              block={selectedBlock}
              busy={busy}
              removable={owner.page.allowRemove}
              onBack={() => (selectedBlock ? setSelectedBlockId(null) : closeInspector())}
              onSectionSettings={(settings) => {
                const at = { page: owner.page.key, section: selected.id };
                const before = selected.settings;
                run(
                  () => updateSection.mutate({ ...at, settings }),
                  () => updateSection.mutate({ ...at, settings: before }),
                );
              }}
              onBlockSettings={(block, settings) => {
                const at = { page: owner.page.key, section: selected.id, block };
                const before = selected.blocks.find((item) => item.id === block)?.settings ?? {};
                run(
                  () => updateBlock.mutate({ ...at, settings }),
                  () => updateBlock.mutate({ ...at, settings: before }),
                );
              }}
              onToggle={() => setVisibility(owner.page.key, selected)}
              onRemoveSection={removeSelectedSection}
              onRemoveBlock={removeSelectedBlock}
              onSelectBlock={(blockId) => openSection(selected.id, blockId)}
              onAddBlock={(type) => addBlock.mutate({ page: owner.page.key, section: selected.id, type })}
            />
          ) : (
            <>
              <div className="flex shrink-0 items-center gap-3 border-b px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold tracking-tight">
                    {rail === "add" && target && !target.main ? t("addTo", { group: target.page.title }) : (page?.title ?? t("page"))}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {t("componentCount", { count: tree.reduce((total, group) => total + group.page.sections.length, 0) })}
                  </p>
                </div>
                <WidgetIcon className="size-5" />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {rail === "settings" ? (
                  <ThemeSettingsPanel
                    editor={editor.data}
                    update={themeSettings}
                    onPreviewTokens={previewTokens}
                  />
                ) : rail === "add" && target ? (
                  <WidgetLibrary
                    catalog={catalog.filter((widget) => (widget.zones?.length ? widget.zones : ["main"]).includes(zoneOf(target)))}
                    sections={target.page.sections}
                    busy={busy}
                    insertAt={insert?.index ?? null}
                    onCancelInsert={() => setInsert((current) => (current ? { ...current, index: null } : current))}
                    onAdd={(widget) => {
                      history.clear();
                      addSection.mutate(
                        {
                          page: target.page.key,
                          widget,
                          ...(insert?.index == null ? {} : { position: insert.index }),
                        },
                        {
                          onSuccess: (data) => {
                            setInsert(null);
                            setRail("components");
                            const before = new Set(target.page.sections.map((item) => item.id));
                            const added = Object.values(data ?? {})[0]?.page?.sections?.find(
                              (item) => !before.has(item.id),
                            );
                            if (added) openSection(added.id);
                          },
                        },
                      );
                    }}
                  />
                ) : (
                  <div className="space-y-1">
                    {tree.map((group, index) => (
                      <section key={group.key} className={cn(index > 0 && "border-t pt-2")}>
                        <GroupHeader
                          title={group.main ? t("mainContent") : group.page.title}
                          count={group.page.sections.length}
                          canAdd={group.page.allowAdd}
                          onAdd={() => {
                            setInsert({ page: group.page.key, index: null });
                            setRail("add");
                          }}
                        />
                        {group.page.sections.length === 0 ? (
                          <EmptyState
                            onAdd={() => {
                              setInsert({ page: group.page.key, index: null });
                              setRail("add");
                            }}
                          />
                        ) : (
                          <SectionTree
                            sections={group.page.sections}
                            catalog={catalog}
                            selectedId={selectedId}
                            selectedBlockId={selectedBlockId}
                            expandedId={expandedId}
                            busy={busy}
                            removable={group.page.allowRemove}
                            reorderable={group.page.allowReorder}
                            insertable={group.page.allowAdd}
                            onSelect={(id) => openSection(id)}
                            hoveredId={hoveredId}
                            onHover={setHoveredId}
                            onExpand={setExpandedId}
                            onReorderPreview={reorderPreview}
                            onInsert={(position) => {
                              setInsert({ page: group.page.key, index: position });
                              setRail("add");
                            }}
                            onReorder={(ids) =>
                              commitOrder(group.page.key, group.page.sections.map((section) => section.id), ids)
                            }
                            onReorderBlocks={(section, ids) =>
                              commitBlockOrder(
                                group.page.key,
                                section,
                                group.page.sections.find((item) => item.id === section)?.blocks.map((block) => block.id) ?? ids,
                                ids,
                              )
                            }
                            onReorderBlocksPreview={reorderBlocksPreview}
                            onToggle={(section: PageSection) => setVisibility(group.page.key, section)}
                            onDropped={(sectionId, blockId) => focusPreview(sectionId, blockId)}
                            onRemove={(section) => removeSectionFromTree(group.page.key, section)}
                            onRemoveBlock={(sectionId, blockId) => removeBlockFromTree(group.page.key, sectionId, blockId)}
                            onSelectBlock={(sectionId, blockId) => openSection(sectionId, blockId)}
                            onAddBlock={(sectionId, type) => {
                              history.clear();
                              addBlock.mutate({ page: group.page.key, section: sectionId, type });
                            }}
                          />
                        )}
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>

        <div className="flex min-w-0 flex-1">
          <PreviewCanvas
            ref={frame}
            url={previewUrl}
            connected={previewAlive}
            host={`${platform.subdomain}.${hostSuffix(previewUrl)}`}
            tabTitle={page ? `${platform.name} – ${page.title}` : platform.name}
            pageTitle={page?.title}
            onBack={trail.past.length ? stepBack : undefined}
            onForward={trail.future.length ? stepForward : undefined}
            device={device}
            loading={preview.isPending}
            ready={previewReady}
            error={preview.isError}
            busy={busy}
            onRefresh={() => bridge.refresh()}
            toolbar={
              inspecting && selected && owner ? (
                <SectionToolbar
                  section={selected}
                  widget={selectedWidget}
                  index={selectedIndex}
                  total={ownerSections.length}
                  busy={busy}
                  onMove={moveSelected}
                  onToggle={() => setVisibility(owner.page.key, selected)}
                  onRemove={removeSelectedSection}
                  onClose={closeInspector}
                />
              ) : null
            }
          />
        </div>
      </div>
    </div>
  );
}

const MAIN_GROUP = "main";

function previewPath(page: { kind?: string; key: string; slug: string } | undefined, latestPost: string | null): string {
  if (!page) return "/";
  if (page.kind !== "template") return page.slug;
  if (page.key === "article") return `/blog/${encodeURIComponent(latestPost ?? "_sample")}`;
  return "/blog";
}

const HOME_PAGE = "home";

const MonoWidgetIcon = ({ className }: { className?: string }) => <WidgetIcon mono className={className} />;

const SOFT_LINES = "[--border:color-mix(in_oklch,var(--line)_55%,transparent)]";

type TreeGroup = { key: string; page: ThemePage; main: boolean };

const zoneOf = (group: TreeGroup): WidgetZone =>
  group.key === "header-group" ? "header" : group.key === "footer-group" ? "footer" : "main";

function GroupHeader({
  title,
  count,
  canAdd,
  onAdd,
}: {
  title: string;
  count: number;
  canAdd: boolean;
  onAdd: () => void;
}) {
  const t = useTranslations("theme");

  return (
    <div className="flex items-center gap-2 px-2 pb-1 pt-2">
      <p className="flex-1 text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
        <span className="ms-1.5 font-normal text-muted-foreground">{count}</span>
      </p>
      {canAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={t("addTo", { group: title })}
          title={t("addTo", { group: title })}
          className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <IconPlus className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  const t = useTranslations("theme");

  return (
    <div className="space-y-2 rounded-lg border border-dashed px-3 py-8 text-center">
      <p className="text-xs text-muted-foreground">{t("noSections")}</p>
      <button
        type="button"
        onClick={onAdd}
        className="text-xs font-medium text-primary hover:underline"
      >
        {t("addSection")}
      </button>
    </div>
  );
}

function hostSuffix(url: string | null): string {
  const origin = url ? safeOrigin(url) : null;
  if (!origin) return "";

  const host = new URL(origin).host;
  return host.split(".").slice(1).join(".");
}

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
