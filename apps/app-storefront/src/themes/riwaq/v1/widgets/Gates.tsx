import { SmartLink } from '@/components/SmartLink';
import type { WidgetProps } from '@/types/theme';
import { Icon, type IconName } from './_icons';

interface GateSettings {
  title?: string;
  href?: string;
  icon?: IconName;
}

export function Gates({ blocks }: WidgetProps) {
  const gates = blocks.filter((block) => (block.settings as GateSettings).title);
  if (!gates.length) return null;

  return (
    <section className="rwq-section rwq-section--tight">
      <div className="rwq-container rwq-gates">
        {gates.map((block) => {
          const gate = block.settings as GateSettings;
          return (
            <SmartLink key={block.id} href={gate.href || '/courses'} className="rwq-gate" data-academyos-block={block.id}>
              {gate.title}
              <Icon name={gate.icon ?? 'target'} size={36} />
            </SmartLink>
          );
        })}
      </div>
    </section>
  );
}
