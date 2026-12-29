import { SmartLink } from '@/components/SmartLink';
import { categoryLinks } from '@/lib/category-types';
import type { WidgetProps } from '@/types/theme';
import { Icon, ICON_NAMES, type IconName } from './_icons';
import { Heading, Section } from './_shared';

interface ChipsSettings {
  title?: string;
  source?: string;
}

const iconOf = (name: string | undefined): IconName => (name && (ICON_NAMES as readonly string[]).includes(name) ? (name as IconName) : 'book');

export function CategoryChips({ section, settings, blocks }: WidgetProps<ChipsSettings>) {
  const chips = categoryLinks(section.resolved, blocks, { source: settings.source, labelKey: 'name' });
  if (!chips.length) return null;

  return (
    <Section className="rwq-section--tight">
      <Heading title={settings.title} />
      <div className="rwq-chips">
        {chips.map((chip) => (
          <SmartLink key={chip.id} href={chip.href} className="rwq-catchip" data-academyos-block={chip.block}>
            <Icon name={iconOf(chip.icon)} size={16} />
            {chip.label}
          </SmartLink>
        ))}
      </div>
    </Section>
  );
}
