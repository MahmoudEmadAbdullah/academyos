import type { WidgetProps } from '@/types/theme';
import { AnnouncementClient } from './AnnouncementClient';
import { readableOn } from './_shared';

interface AnnouncementSettings {
  text?: string;
  href?: string;
  dismissible?: boolean;
  marquee?: boolean;
  background?: string;
  color?: string;
}

export function AnnouncementBar({ section, settings, blocks }: WidgetProps<AnnouncementSettings>) {
  const messages = [
    { id: 'main', text: settings.text, href: settings.href },
    ...blocks.map((block) => ({
      id: block.id,
      text: block.settings.text as string | undefined,
      href: block.settings.href as string | undefined,
    })),
  ].filter((message): message is { id: string; text: string; href: string | undefined } => Boolean(message.text?.trim()));

  if (!messages.length) return null;

  return (
    <AnnouncementClient
      id={section.id}
      messages={messages}
      dismissible={settings.dismissible !== false}
      marquee={Boolean(settings.marquee) && messages.length > 1}
      background={settings.background || '#0d1425'}
      color={settings.color || readableOn(settings.background) || '#ffffff'}
    />
  );
}
