import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { BandTabs } from './BandTabs';
import { CourseTile, distribute } from './_catalog';
import { Action } from './_shared';

interface BandSettings {
  title?: string;
  text?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

interface TrackSettings {
  name?: string;
  courses?: string[];
}

export function DiscoveryBand({ settings, blocks, platform }: WidgetProps<BandSettings>) {
  if (catalogScale(platform.catalogSize) === 'cards') return null;

  const tracks = distribute(
    blocks.map((block) => {
      const track = block.settings as TrackSettings;
      return {
        id: block.id,
        name: track.name ?? '',
        picked: Boolean(track.courses?.length),
        courses: (block.resolved?.courses as CourseCard[] | undefined) ?? [],
      };
    }),
    3,
  ).filter((track) => track.courses.length);

  if (!tracks.length) return null;

  return (
    <section className="rwq-section rwq-section--tight">
      <div className="rwq-container">
        <div className="rwq-band">
          <div className="rwq-band__copy">
            {settings.title ? <h2>{settings.title}</h2> : null}
            {settings.text ? <p>{settings.text}</p> : null}
            <Action label={settings.buttonLabel} href={settings.buttonHref} variant="light" arrow small />
          </div>
          <BandTabs
            tabs={tracks.map((track) => ({
              id: track.id,
              label: track.name,
              panel: track.courses.map((course) => <CourseTile key={course.id} course={course} platform={platform} />),
            }))}
          />
        </div>
      </div>
    </section>
  );
}
