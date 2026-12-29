import Link from 'next/link';
import { lessonHref } from '@/lib/routes';
import type { OutlineNode } from './course-outline';
import { getI18n } from '@/lib/i18n/current';

const clock = (totalSec: number): string => {
  const minutes = Math.floor(totalSec / 60);
  const seconds = Math.floor(totalSec % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

const countLessons = (nodes: OutlineNode[]): number =>
  nodes.reduce((sum, node) => sum + (node.type === 'lesson' ? 1 : countLessons(node.children)), 0);

export async function OutlineList({
  nodes,
  courseSlug,
  current,
  completed,
  locked = false,
}: {
  nodes: OutlineNode[];
  courseSlug: string;
  current?: string;
  completed?: ReadonlySet<string>;
  locked?: boolean;
}) {
  const { m, f } = await getI18n();
  return (
    <ol className="sc-outline">
      {nodes.map((node) => {
        if (node.type === 'section') {
          const total = countLessons(node.children);

          return (
            <li key={node.section._id} className="sc-outline__section">
              <details open>
                <summary className="sc-outline__title">
                  <span>{node.section.title}</span>
                  <span className="sc-outline__count">{m.common.lessons(total)}</span>
                </summary>
                <OutlineList
                  nodes={node.children}
                  courseSlug={courseSlug}
                  current={current}
                  completed={completed}
                  locked={locked}
                />
              </details>
            </li>
          );
        }

        const { lesson } = node;
        const done = completed?.has(lesson._id);
        const closed = locked && !lesson.preview;

        return (
          <li key={lesson._id}>
            <Link
              href={lessonHref(courseSlug, lesson._id)}
              className="sc-outline__lesson"
              aria-current={lesson._id === current ? 'page' : undefined}
              data-done={done ? '' : undefined}
              data-locked={closed ? '' : undefined}
            >
              {done ? <span className="sc-sr">{m.course.doneMark}</span> : null}
              <span className="sc-outline__num" aria-hidden={done || undefined}>
                {done ? '✓' : f.number(node.number)}
              </span>
              <span className="sc-outline__name">{lesson.title}</span>
              {lesson.preview ? <span className="sc-outline__preview">{m.course.preview}</span> : null}
              <span className="sc-outline__kind">
                {lesson.kind === 'VIDEO' && lesson.durationSec ? clock(lesson.durationSec) : m.course.kind[lesson.kind]}
              </span>
              {closed ? (
                <svg className="sc-outline__lock" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={m.course.membersOnly}>
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
