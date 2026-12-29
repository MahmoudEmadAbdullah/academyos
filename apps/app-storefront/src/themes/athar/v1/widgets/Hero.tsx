import { SmartLink } from '@/components/SmartLink';
import { SafeImage } from '@/components/SafeImage';
import { formatFor, getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Capsule } from './_art';
import { Icon } from './_icons';
import { Action, Marked, Eyebrow } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  quickLabel?: string;
  image1?: string;
  image2?: string;
  image3?: string;
  cardTitle?: string;
  cardNote?: string;
  noticeTitle?: string;
  noticeText?: string;
  rating?: number;
  align?: string;
}

interface QuickLink {
  label?: string;
  href?: string;
}

export function Hero({ settings, blocks, platform }: WidgetProps<HeroSettings>) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);

  if (settings.align === 'center') {
    return (
      <section className="atr-pagehead">
        <div className="atr-container">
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
  const faces = [settings.image2, settings.image3, settings.image1].filter(Boolean) as string[];

  return (
    <section className="ath-zone">
      <div className="atr-container ath-hero">
        <div>
          {settings.badge ? (
            <span className="ath-social">
              {faces.length ? (
                <span className="ath-faces" aria-hidden="true">
                  {faces.map((face) => (
                    <SafeImage key={face} src={face} alt="" width={60} height={60} fallback={null} />
                  ))}
                </span>
              ) : null}
              {settings.badge}
            </span>
          ) : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p className="ath-hero__lead">{settings.subtitle}</p> : null}

          <form action="/courses" method="get" role="search" className="ath-bigsearch">
            <Icon name="search" size={18} />
            <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
            <button type="submit" className="atr-btn atr-btn--primary">
              {settings.buttonLabel || m.theme.search}
            </button>
          </form>

          {quick.length ? (
            <div className="ath-quick">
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

        <div className="ath-caps">
          <Capsule slot={1} src={settings.image1} />
          <Capsule slot={2} src={settings.image2} priority />
          <Capsule slot={3} src={settings.image3} />
          {settings.cardTitle ? (
            <div className="ath-float ath-float--a">
              <b>{settings.cardTitle}</b>
              {settings.cardNote}
              <span className="ath-bar" aria-hidden="true">
                <i style={{ inlineSize: '63%' }} />
              </span>
            </div>
          ) : null}
          {settings.noticeTitle ? (
            <div className="ath-float ath-float--b">
              <b>{settings.noticeTitle}</b>
              {settings.noticeText}
            </div>
          ) : null}
          {settings.rating ? (
            <div className="ath-float ath-float--c">
              <span className="ath-stars" aria-hidden="true">★★★★★</span>
              <b>{f.number(settings.rating, 1)}</b>
            </div>
          ) : null}
        </div>
      </div>

      <svg className="ath-ribbon" viewBox="0 0 1400 150" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="ath-ribbon">
            <stop offset="0" stopColor="var(--atr-p2)" stopOpacity=".22" />
            <stop offset=".55" stopColor="var(--atr-p1)" stopOpacity=".2" />
            <stop offset="1" stopColor="var(--atr-p3)" stopOpacity=".34" />
          </linearGradient>
        </defs>
        <path d="M0 92 C 320 10, 560 150, 860 86 S 1240 30, 1400 96 V150 H0Z" fill="url(#ath-ribbon)" />
        <path d="M0 122 C 340 60, 620 160, 900 112 S 1240 72, 1400 122 V150 H0Z" fill="var(--color-bg)" />
      </svg>
    </section>
  );
}
