import { SafeImage } from '@/components/SafeImage';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Eyebrow, Marked } from './_shared';

interface MatnSettings {
  eyebrow?: string;
  quote?: string;
  name?: string;
  role?: string;
  image?: string;
}

interface NoteBlock {
  text?: string;
  name?: string;
}
interface StatBlock {
  value?: string;
  label?: string;
}

export function MatnNotes({ settings, blocks, platform }: WidgetProps<MatnSettings>) {
  const of = <T,>(type: string) => blocks.filter((block) => block.type === type) as (Block & { settings: T })[];
  const notes = of<NoteBlock>('note').filter((block) => block.settings.text);
  const stats = of<StatBlock>('stat').filter((block) => block.settings.value).slice(0, 4);
  if (!settings.quote && !notes.length && !stats.length) return null;
  const number = new Intl.NumberFormat(platform.locale === 'en' ? 'en' : 'ar-EG');

  return (
    <section className="mtd-band" data-band="ink">
      <span className="mtd-threads mtd-threads--full" aria-hidden="true" />
      <div className="mtn-container">
        {settings.quote ? (
          <div className={settings.image ? 'mtd-band__in' : 'mtd-band__in mtd-band__in--solo'}>
            {settings.image ? (
              <figure className="mtd-band__img">
                <SafeImage src={settings.image} alt="" width={480} height={640} sizes="(max-width: 760px) 160px, 300px" />
              </figure>
            ) : null}
            <div>
              {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
              <blockquote className="mtd-band__quote">
                <Marked text={settings.quote} />
              </blockquote>
              {settings.name ? (
                <p className="mtd-band__who">
                  <b>{settings.name}</b>
                  {settings.role}
                </p>
              ) : null}
            </div>
            {notes.length ? (
              <aside className="mtd-notes">
                {notes.map((block, index) => (
                  <p key={block.id} className="mtd-note" data-academyos-block={block.id}>
                    <b>{number.format(index + 1)}</b>
                    {block.settings.text}
                    {block.settings.name ? <span className="mtd-note__who">{block.settings.name}</span> : null}
                  </p>
                ))}
              </aside>
            ) : null}
          </div>
        ) : null}
        {stats.length ? (
          <div className="mtd-band__figs" style={{ '--cols': stats.length } as React.CSSProperties}>
            {stats.map((block) => (
              <div key={block.id} data-academyos-block={block.id}>
                <b dir="auto">{block.settings.value}</b>
                <span>{block.settings.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
