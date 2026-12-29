import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Grid, Heading, Section } from './_shared';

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

      <Grid columns={settings.columns ?? 2}>
        {blocks.map((block) => {
          const tile = block.settings as TileBlock;
          const Tag = tile.href ? 'a' : 'div';

          return (
            <Tag key={block.id} data-academyos-block={block.id} className="hsa-tile" href={tile.href}>
              {tile.image && <SafeImage src={tile.image} alt={tile.title ?? ''} width={720} height={520} fallback={null} />}

              {tile.eyebrow && <p className="hsa-tile__eyebrow">{tile.eyebrow}</p>}
              {tile.title && <h3 className="hsa-tile__title">{tile.title}</h3>}
              {tile.buttonLabel && (
                <span className="hsa-btn hsa-btn--light" style={{ alignSelf: 'start' }}>
                  {tile.buttonLabel}
                </span>
              )}
            </Tag>
          );
        })}
      </Grid>
    </Section>
  );
}
