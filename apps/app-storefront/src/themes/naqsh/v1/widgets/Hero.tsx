import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Groove, Portal } from './_art';
import { Icon } from './_icons';
import { Action, Eyebrow, Marked } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  quickLabel?: string;
  image?: string;
  cardTitle?: string;
  cardNote?: string;
  cardProgress?: number;
  liveTitle?: string;
  liveNote?: string;
  liveTag?: string;
  rating?: number;
  ratingLabel?: string;
  align?: string;
}

interface QuickLink {
  label?: string;
  href?: string;
}

export function Hero({ settings, blocks, platform }: WidgetProps<HeroSettings>) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const ltr = platform.direction === 'ltr';

  if (settings.align === 'center') {
    return (
      <section className="nqs-pagehead" data-band="default">
        <div className="nqs-container">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p>{settings.subtitle}</p> : null}
          <Action label={settings.buttonLabel} href="/courses" />
        </div>
      </section>
    );
  }

  const quick = blocks.filter((block) => block.type === 'quick' && (block.settings as QuickLink).label);

  return (
    <section className="nqd-hero" data-band="default">
      <div className="nqd-hero__pit">
        <Portal
          w={952}
          h={950}
          seed={41}
          rings={10}
          src={settings.image}
          position="50% 14%"
          cx={ltr ? 0.6 : 0.4}
          cy={0.5}
          rx={0.545}
          ry={0.475}
          core={0.52}
          drift={[ltr ? 0.08 : -0.08, 0.04]}
          wobble={0.07}
          depth={2.1}
          orbit={3}
          points={48}
          priority
          sizes="(max-width: 760px) 80vw, 560px"
        />
        {settings.cardTitle ? (
          <div className="nqd-plaque nqd-plaque--a">
            <b>{settings.cardTitle}</b>
            {settings.cardNote}
            <Groove percent={settings.cardProgress ?? 68} />
          </div>
        ) : null}
        {settings.rating ? (
          <div className="nqd-plaque nqd-plaque--b">
            <span className="nqd-score">{f.number(settings.rating, 1)}</span>
            {settings.ratingLabel}
          </div>
        ) : null}
        {settings.liveTitle ? (
          <div className="nqd-plaque nqd-plaque--c">
            {settings.liveTag ? <span className="nqd-tag nqd-tag--ok">{settings.liveTag}</span> : null}
            <span>
              <b>{settings.liveTitle}</b>
              {settings.liveNote}
            </span>
          </div>
        ) : null}
      </div>

      <div className="nqd-hero__text">
        {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
        {settings.title ? (
          <h1>
            <Marked text={settings.title} />
          </h1>
        ) : null}
        {settings.subtitle ? <p className="nqd-hero__lead">{settings.subtitle}</p> : null}

        <form action="/courses" method="get" role="search" className="nqd-bigsearch">
          <Icon name="search" size={18} />
          <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
          <button type="submit" className="nqs-btn nqs-btn--primary">
            {settings.buttonLabel || m.theme.search}
          </button>
        </form>

        {quick.length ? (
          <div className="nqd-quick">
            {settings.quickLabel ? <span>{settings.quickLabel}</span> : null}
            {quick.map((block) => {
              const link = block.settings as QuickLink;
              return (
                <SmartLink key={block.id} href={link.href || '/courses'} data-academyos-block={block.id}>
                  {link.label}
                </SmartLink>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
