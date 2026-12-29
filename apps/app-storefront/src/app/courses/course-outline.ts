import type { StoreLesson, StoreSection } from '@/lib/courses';

export type OutlineNode =
  | { type: 'section'; section: StoreSection; children: OutlineNode[] }
  | { type: 'lesson'; lesson: StoreLesson; number: number };

export function buildOutline(sections: StoreSection[], lessons: StoreLesson[]) {
  let counter = 0;
  const flat: StoreLesson[] = [];

  const childrenOf = (parent: string | null): OutlineNode[] => {
    const items: ({ at: number } & ({ kind: 'section'; section: StoreSection } | { kind: 'lesson'; lesson: StoreLesson }))[] = [
      ...sections
        .filter((section) => (section.parent ?? null) === parent)
        .map((section) => ({ at: section.position, kind: 'section' as const, section })),
      ...lessons
        .filter((lesson) => (lesson.section ?? null) === parent)
        .map((lesson) => ({ at: lesson.position, kind: 'lesson' as const, lesson })),
    ].sort((a, b) => a.at - b.at);

    return items.map((item) => {
      if (item.kind === 'section') {
        return { type: 'section', section: item.section, children: childrenOf(item.section._id) };
      }
      flat.push(item.lesson);
      return { type: 'lesson', lesson: item.lesson, number: ++counter };
    });
  };

  const tree = childrenOf(null);
  return { tree, flat };
}
