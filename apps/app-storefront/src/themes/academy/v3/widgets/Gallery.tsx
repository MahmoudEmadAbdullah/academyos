import type { WidgetProps } from '@/types/theme';
import { Media } from './_art';
import { Arrow, Grid, Heading, Section } from './_shared';

interface GallerySettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  columns?: number;
  background?: string;
}

interface TileBlock {
  title?: string;
  eyebrow?: string;
  image?: string;
  href?: string;
  buttonLabel?: string;
}

export function Gallery({ settings, blocks }: WidgetProps<GallerySettings>) {
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <Grid columns={settings.columns ?? 2} className="acd-gallery">
        {blocks.map((block) => {
          const tile = block.settings as TileBlock;
          const Tag = tile.href ? 'a' : 'div';
          return (
            <Tag key={block.id} data-academyos-block={block.id} className="acd-gtile" href={tile.href}>
              <Media src={tile.image} alt={tile.title ?? ''} seed={`tile-${block.id}`} width={760} height={560} />
              <div className="acd-gtile__text">
                {tile.eyebrow && <small>{tile.eyebrow}</small>}
                {tile.title && <h3>{tile.title}</h3>}
                {tile.buttonLabel && (
                  <span className="acd-gtile__go">
                    {tile.buttonLabel}
                    <Arrow size={14} />
                  </span>
                )}
              </div>
            </Tag>
          );
        })}
      </Grid>
    </Section>
  );
}
