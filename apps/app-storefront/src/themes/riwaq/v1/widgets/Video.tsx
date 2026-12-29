import { getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

interface VideoSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  url?: string;
  background?: string;
}

export function Video({ settings, platform }: WidgetProps<VideoSettings>) {
  const m = getMessages(platform.locale);
  const src = toEmbed(settings.url);
  if (!src) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align="center" />
      <div className="rwq-video">
        <iframe
          src={src}
          title={settings.title ?? m.theme.video}
          allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    </Section>
  );
}

function toEmbed(url?: string): string | null {
  if (!url) return null;
  const youtube = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return url.startsWith('http') ? url : null;
}
