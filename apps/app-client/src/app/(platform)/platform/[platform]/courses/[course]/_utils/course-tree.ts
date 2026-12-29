import type { CourseItemType, CourseOutline, CourseSection, Lesson } from "@/lib/types/platforms";

export type TreeNode =
  | { id: string; type: "SECTION"; section: CourseSection; children: TreeNode[] }
  | { id: string; type: "LESSON"; lesson: Lesson };

export const nodeKey = (type: CourseItemType, id: string) => `${type}:${id}`;

export function parseNodeKey(key: string): { type: CourseItemType; id: string } {
  const [type, id] = key.split(":");
  return { type: type as CourseItemType, id };
}

export function buildCourseTree({ sections, lessons }: Pick<CourseOutline, "sections" | "lessons">): TreeNode[] {
  const childrenOf = (parent: string | null): TreeNode[] => {
    const nodes: (TreeNode & { position: number })[] = [
      ...sections
        .filter((section) => (section.parent ?? null) === parent)
        .map((section) => ({
          id: nodeKey("SECTION", section._id),
          type: "SECTION" as const,
          section,
          children: childrenOf(section._id),
          position: section.position,
        })),
      ...lessons
        .filter((lesson) => (lesson.section ?? null) === parent)
        .map((lesson) => ({
          id: nodeKey("LESSON", lesson._id),
          type: "LESSON" as const,
          lesson,
          position: lesson.position,
        })),
    ];

    return nodes.sort((a, b) => a.position - b.position);
  };

  return childrenOf(null);
}

export function moveTargets(
  node: TreeNode,
  sections: CourseSection[],
): { id: string | null; title: string; depth: number }[] {
  const current = node.type === "LESSON" ? (node.lesson.section ?? null) : (node.section.parent ?? null);
  const hasSubsections =
    node.type === "SECTION" && sections.some((section) => section.parent === node.section._id);

  const targets: { id: string | null; title: string; depth: number }[] = [{ id: null, title: "", depth: 0 }];

  for (const section of sections.filter((item) => !item.parent)) {
    const self = node.type === "SECTION" && node.section._id === section._id;
    if (!self && !hasSubsections) targets.push({ id: section._id, title: section.title, depth: 1 });

    if (node.type === "LESSON") {
      for (const sub of sections.filter((item) => item.parent === section._id)) {
        targets.push({ id: sub._id, title: sub.title, depth: 2 });
      }
    }
  }

  return targets.filter((target) => target.id !== current);
}

export function lessonOrder(nodes: TreeNode[]): string[] {
  const out: string[] = [];
  const walk = (list: TreeNode[]) => {
    for (const node of list) {
      if (node.type === "LESSON") out.push(node.lesson._id);
      else walk(node.children);
    }
  };
  walk(nodes);
  return out;
}
