import type { PlatformSummary, RenderedPage, StudentSummary } from '@/types/platform';
import type { ThemeLayout } from '@/types/theme';
import { SectionRenderer } from './SectionRenderer';

const MAIN = 'main';

export function groupSlots({
  rendered,
  layout,
  platform,
  student,
  preview,
}: {
  rendered: Pick<RenderedPage, 'groups' | 'groupsOrder'>;
  layout: ThemeLayout;
  platform: PlatformSummary;
  student?: StudentSummary | null;
  preview?: boolean;
}): { before?: React.ReactNode; after?: React.ReactNode } {
  const groups = rendered.groups ?? [];
  if (!groups.length) return {};

  const order = rendered.groupsOrder?.length ? rendered.groupsOrder : groups.map((group) => group.key);
  const mainAt = order.indexOf(MAIN);
  const draw = (keys: string[]) =>
    keys
      .map((key) => groups.find((group) => group.key === key))
      .filter((group): group is NonNullable<typeof group> => Boolean(group))
      .map((group) => (
        <SectionRenderer
          key={group.key}
          sections={group.sections}
          theme={layout}
          platform={platform}
          student={student}
          preview={preview}
        />
      ));

  const before = mainAt < 0 ? order : order.slice(0, mainAt);
  const after = mainAt < 0 ? [] : order.slice(mainAt + 1);
  return { before: <>{draw(before)}</>, after: <>{draw(after)}</> };
}
