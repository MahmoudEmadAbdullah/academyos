import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';

interface LogosSettings {
  title?: string;
  background?: string;
}

interface LogoBlock {
  name?: string;
  image?: string;
}

export function Logos({ settings, blocks }: WidgetProps<LogosSettings>) {
  const logos = blocks.filter((block) => {
    const logo = block.settings as LogoBlock;
    return logo.name || logo.image;
  });
  if (!logos.length) return null;

  return (
    <section className="nqs-container nqd-logos" data-band={settings.background ?? 'default'}>
      {settings.title ? <small>{settings.title}</small> : null}
      {logos.map((block) => {
        const logo = block.settings as LogoBlock;
        return (
          <span key={block.id} data-academyos-block={block.id} className="nqd-blind">
            {logo.image ? <SafeImage src={logo.image} alt={logo.name ?? ''} width={140} height={34} fallback={<span dir="auto">{logo.name}</span>} /> : <span dir="auto">{logo.name}</span>}
          </span>
        );
      })}
    </section>
  );
}
