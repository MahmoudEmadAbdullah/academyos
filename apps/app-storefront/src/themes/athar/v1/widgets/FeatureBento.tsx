import { SafeImage } from '@/components/SafeImage';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

interface BentoSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  background?: string;
}

interface TileBlock {
  kind?: string;
  title?: string;
  text?: string;
  value?: string;
  image?: string;
  caption?: string;
  code?: string;
}

const DEMO_PROGRESS = [63, 40, 75];

export function FeatureBento({ section, settings, blocks }: WidgetProps<BentoSettings>) {
  if (!blocks.length) return null;
  const courses = ((section.resolved?.courses as CourseCard[] | undefined) ?? []).slice(0, 3);

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div className="ath-bento">
        {blocks.map((block) => {
          const tile = block.settings as TileBlock;
          return (
            <article key={block.id} data-academyos-block={block.id} data-kind={tile.kind ?? 'number'} className="ath-tile">
              {tile.value ? <span className="ath-big" dir="auto">{tile.value}</span> : null}
              {tile.title ? <h3>{tile.title}</h3> : null}
              {tile.text ? <p>{tile.text}</p> : null}

              {tile.kind === 'courses' && courses.length ? (
                <div className="ath-tile__ui">
                  {courses.map((course, index) => (
                    <div key={course.id} className="ath-mini">
                      <b>{course.title}</b>
                      <span className="ath-bar" aria-hidden="true">
                        <i style={{ inlineSize: `${DEMO_PROGRESS[index]}%` }} />
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {tile.kind === 'streak' ? (
                <div className="ath-tile__ui ath-streak" aria-hidden="true">
                  {[1, 1, 1, 1, 1, 0, 0].map((lit, index) => (
                    <i key={index} data-lit={lit || undefined} />
                  ))}
                </div>
              ) : null}

              {tile.kind === 'certificate' ? (
                <>
                  {tile.caption ? (
                    <div className="ath-tile__ui ath-tile__ui--half">
                      <div className="ath-mini">
                        <b>{tile.caption}</b>
                        {tile.code ? <small dir="ltr">{tile.code}</small> : null}
                      </div>
                    </div>
                  ) : null}
                  {tile.image ? (
                    <span className="ath-tile__photo">
                      <SafeImage src={tile.image} alt="" width={320} height={320} fallback={null} />
                    </span>
                  ) : null}
                </>
              ) : null}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
