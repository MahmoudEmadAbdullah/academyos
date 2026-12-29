import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { MarkLine, Num, Ribbon } from './_art';
import { Action, Eyebrow, Marked } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  tagline?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondLabel?: string;
  secondHref?: string;
  proofValue?: string;
  proofText?: string;
  image?: string;
  imageBack?: string;
  imageSide?: string;
  plateTag?: string;
  plateTitle?: string;
  plateNote?: string;
  lessonTag?: string;
  lessonTitle?: string;
  lessonProgress?: number;
  quote?: string;
  quoteBy?: string;
  align?: string;
}

interface NoteBlock {
  text?: string;
}
interface WayBlock {
  title?: string;
  text?: string;
  href?: string;
}
interface FaceBlock {
  image?: string;
}

export function Hero({ settings, blocks, platform }: WidgetProps<HeroSettings>) {
  const of = <T,>(type: string) => blocks.filter((block) => block.type === type) as (Block & { settings: T })[];

  if (settings.align === 'center') {
    return (
      <section className="mtd-pagehead" data-band="ink">
        <span className="mtd-threads" aria-hidden="true" />
        <div className="mtn-container mtd-pagehead__in">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? (
            <p>
              <Marked text={settings.subtitle} />
            </p>
          ) : null}
          <div className="mtd-hero__ctas">
            <Action label={settings.buttonLabel} href={settings.buttonHref || '/courses'} variant="accent" />
          </div>
        </div>
      </section>
    );
  }

  const notes = of<NoteBlock>('note').filter((block) => block.settings.text).slice(0, 2);
  const ways = of<WayBlock>('way').filter((block) => block.settings.title).slice(0, 3);
  const faces = of<FaceBlock>('face').filter((block) => block.settings.image).slice(0, 4);
  const art = Boolean(settings.image);

  return (
    <section className="mtd-hero" data-band="ink">
      <span className="mtd-threads" aria-hidden="true" />
      <div className="mtn-container">
        <div className={art ? 'mtd-hero__in' : 'mtd-hero__in mtd-hero__in--solo'}>
          <div className="mtd-hero__text">
            {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
            {settings.title ? (
              <h1>
                <Marked text={settings.title} />
                {settings.tagline ? (
                  <small>
                    <Marked text={settings.tagline} />
                  </small>
                ) : null}
              </h1>
            ) : null}
            {settings.subtitle ? (
              <p className="mtd-hero__lead">
                <Marked text={settings.subtitle} />
              </p>
            ) : null}
            <div className="mtd-hero__ctas">
              <Action label={settings.buttonLabel} href={settings.buttonHref} variant="accent" />
              <Action label={settings.secondLabel} href={settings.secondHref} variant="glass" />
            </div>
            {settings.proofValue ? (
              <p className="mtd-proof">
                {faces.length ? (
                  <span className="mtd-faces">
                    {faces.map((block) => (
                      <SafeImage key={block.id} src={block.settings.image} alt="" width={76} height={76} />
                    ))}
                  </span>
                ) : null}
                <span>
                  <b>{settings.proofValue}</b>
                  {settings.proofText}
                </span>
              </p>
            ) : null}
            {notes.length ? (
              <aside className="mtd-notes mtd-notes--row">
                {notes.map((block, index) => (
                  <p key={block.id} className="mtd-note" data-academyos-block={block.id}>
                    <b>{new Intl.NumberFormat(platform.locale === 'en' ? 'en' : 'ar-EG').format(index + 1)}</b>
                    {block.settings.text}
                  </p>
                ))}
              </aside>
            ) : null}
          </div>

          {art ? (
            <div className="mtd-shelf" aria-hidden="true">
              {settings.imageBack ? (
                <figure className="mtd-plate mtd-plate--a">
                  <SafeImage src={settings.imageBack} alt="" width={380} height={500} sizes="200px" />
                </figure>
              ) : null}
              {settings.imageSide ? (
                <figure className="mtd-plate mtd-plate--b">
                  <SafeImage src={settings.imageSide} alt="" width={400} height={520} sizes="200px" />
                </figure>
              ) : null}
              <figure className="mtd-plate mtd-plate--main">
                <Ribbon />
                <SafeImage src={settings.image} alt="" width={640} height={860} priority sizes="(max-width: 760px) 240px, 320px" />
                <Num value={1} locale={platform.locale} className="mtd-card__num" />
                {settings.plateTitle ? (
                  <figcaption>
                    {settings.plateTag ? <span className="mtd-pill mtd-pill--glass">{settings.plateTag}</span> : null}
                    <b>{settings.plateTitle}</b>
                    {settings.plateNote ? <small>{settings.plateNote}</small> : null}
                  </figcaption>
                ) : null}
              </figure>
              {settings.lessonTitle ? (
                <div className="mtd-float mtd-float--lesson">
                  {settings.lessonTag ? <small>{settings.lessonTag}</small> : null}
                  <b>{settings.lessonTitle}</b>
                  <MarkLine percent={settings.lessonProgress ?? 22} />
                </div>
              ) : null}
              {settings.quote ? (
                <div className="mtd-float mtd-float--note">
                  <p className="mtd-note">
                    {settings.quote}
                    {settings.quoteBy ? <span className="mtd-note__who">{settings.quoteBy}</span> : null}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {ways.length ? (
          <nav className="mtd-ways">
            {ways.map((block, index) => (
              <SmartLink key={block.id} href={block.settings.href || '/courses'} className={index === 0 ? 'mtd-way mtd-way--on' : 'mtd-way'} data-academyos-block={block.id}>
                <Num value={index + 1} locale={platform.locale} />
                <span>
                  <b>{block.settings.title}</b>
                  {block.settings.text ? <small>{block.settings.text}</small> : null}
                </span>
              </SmartLink>
            ))}
          </nav>
        ) : null}
      </div>
    </section>
  );
}
