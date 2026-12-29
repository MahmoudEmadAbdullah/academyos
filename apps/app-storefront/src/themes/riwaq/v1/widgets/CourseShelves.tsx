import { SmartLink } from '@/components/SmartLink';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { CourseRow, CourseTile, distribute } from './_catalog';
import { Arrow, Heading, Section, cx } from './_shared';

interface ShelvesSettings {
  title?: string;
  subtitle?: string;
  background?: string;
}

interface ShelfSettings {
  category?: string;
  title?: string;
  href?: string;
  courses?: string[];
}

const PER_SHELF = 3;

export function CourseShelves({ settings, blocks, platform }: WidgetProps<ShelvesSettings>) {
  const scale = catalogScale(platform.catalogSize);
  const groups = blocks.map((block) => {
    const shelf = block.settings as ShelfSettings;
    return {
      id: block.id,
      title: shelf.title,
      href: shelf.href,
      picked: Boolean(shelf.courses?.length || shelf.category),
      courses: (block.resolved?.courses as CourseCard[] | undefined) ?? [],
    };
  });

  const all = distribute(groups, Number.MAX_SAFE_INTEGER).flatMap((group) => group.courses);
  if (!all.length) return null;

  const heading = <Heading title={settings.title} subtitle={settings.subtitle} />;

  if (scale === 'cards') {
    return (
      <Section background={settings.background}>
        {heading}
        <div className="rwq-tiles">
          {all.slice(0, PER_SHELF).map((course) => (
            <CourseTile key={course.id} course={course} platform={platform} />
          ))}
        </div>
      </Section>
    );
  }

  if (scale === 'shelf') {
    return (
      <Section background={settings.background}>
        {heading}
        <section className="rwq-shelf rwq-shelf--wide" data-academyos-block={groups[0]?.id}>
          <div className="rwq-shelf__rows">
            {all.slice(0, 6).map((course) => (
              <CourseRow key={course.id} course={course} platform={platform} />
            ))}
          </div>
        </section>
      </Section>
    );
  }

  const shelves = distribute(groups, PER_SHELF).filter((group) => group.courses.length);

  return (
    <Section background={settings.background}>
      {heading}
      <div className={cx('rwq-shelves', shelves.length < 3 && 'rwq-shelves--few')}>
        {shelves.map((shelf) => (
          <section key={shelf.id} className="rwq-shelf" data-academyos-block={shelf.id}>
            <SmartLink href={shelf.href || '/courses'} className="rwq-shelf__head">
              {shelf.title}
              <Arrow size={16} />
            </SmartLink>
            <div className="rwq-shelf__rows">
              {shelf.courses.map((course) => (
                <CourseRow key={course.id} course={course} platform={platform} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </Section>
  );
}
