import { SmartLink } from '@/components/SmartLink';
import { SafeImage } from '@/components/SafeImage';
import { formatFor } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Action, Eyebrow, Marked, Play, toLines } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  note?: string;
  image?: string;
  imageKicker?: string;
  imageTitle?: string;
  imageText?: string;
  sealTitle?: string;
  sealText?: string;
  playingKicker?: string;
  playingTitle?: string;
  faces?: string;
  proofTitle?: string;
  proofText?: string;
  rating?: number;
  ratingText?: string;
  align?: string;
}

export function Hero({ settings, blocks, platform }: WidgetProps<HeroSettings>) {
  const f = formatFor(platform.locale);
  const { title } = settings;
  if (!title) return null;

  const solo = !settings.image || settings.align === 'center';
  const faceBlocks = blocks.filter((block) => (block.settings as { image?: string }).image);
  const faces = faceBlocks.length
    ? faceBlocks.slice(0, 5).map((block) => ({
        id: block.id,
        src: (block.settings as { image: string }).image,
        name: (block.settings as { name?: string }).name ?? '',
      }))
    : toLines(settings.faces)
        .slice(0, 5)
        .map((src, index) => ({ id: String(index), src, name: '' }));
  const hasProof = faces.length > 0 || settings.proofTitle || settings.rating;

  return (
    <section className={`adw-hero${solo ? ' adw-hero--solo' : ''}`}>
      <div className="adw-container adw-hero__grid">
        <div className="adw-hero__copy">
          {settings.badge && <Eyebrow>{settings.badge}</Eyebrow>}
          <h1 className="adw-hero__title">
            <Marked text={title} />
          </h1>
          {settings.subtitle && <p className="adw-hero__text">{settings.subtitle}</p>}

          <div className="adw-hero__actions">
            <Action label={settings.buttonLabel} href={settings.buttonHref} arrow />
            {settings.secondaryLabel && settings.secondaryHref && (
              <SmartLink className="adw-btn adw-btn--ghost" href={settings.secondaryHref}>
                <span className="adw-btn__play">
                  <Play size={12} />
                </span>
                {settings.secondaryLabel}
              </SmartLink>
            )}
          </div>
          {settings.note && <p className="adw-hero__note">{settings.note}</p>}

          {hasProof && (
            <div className="adw-hero__proof">
              {faces.length > 0 && (
                <div className="adw-faces">
                  {faces.map((face) => (
                    <span key={face.id} data-academyos-block={faceBlocks.length ? face.id : undefined}>
                      <SafeImage src={face.src} alt={face.name} width={84} height={84} fallback={null} />
                    </span>
                  ))}
                </div>
              )}
              {settings.proofTitle && (
                <p className="adw-hero__proof-item">
                  <b>{settings.proofTitle}</b>
                  {settings.proofText}
                </p>
              )}
              {settings.rating ? (
                <p className="adw-hero__proof-item">
                  <b>
                    <span className="adw-hero__stars" aria-hidden="true">
                      ★★★★★
                    </span>{' '}
                    {f.number(settings.rating, 1)}
                  </b>
                  {settings.ratingText}
                </p>
              ) : null}
            </div>
          )}
        </div>

        {!solo && (
          <div className="adw-hero__visual">
            <div className="adw-hero__portrait">
              <SafeImage
                src={settings.image}
                alt={settings.imageTitle ?? ''}
                width={720}
                height={900}
                priority
                fallback={null}
              />
            </div>

            {settings.imageTitle && (
              <div className="adw-hero__who">
                {settings.imageKicker && <small>{settings.imageKicker}</small>}
                <strong>{settings.imageTitle}</strong>
                {settings.imageText && <span>{settings.imageText}</span>}
              </div>
            )}

            {settings.sealTitle && (
              <div className="adw-glass adw-hero__seal">
                <Seal />
                <div>
                  <b>{settings.sealTitle}</b>
                  {settings.sealText && <small>{settings.sealText}</small>}
                </div>
              </div>
            )}

            {settings.playingTitle && (
              <div className="adw-glass adw-hero__now">
                <div className="adw-hero__now-row">
                  <span className="adw-hero__now-play">
                    <Play />
                  </span>
                  <div>
                    {settings.playingKicker && <small>{settings.playingKicker}</small>}
                    <b>{settings.playingTitle}</b>
                  </div>
                </div>
                <div className="adw-hero__now-bar" aria-hidden="true">
                  <i />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function Seal({ size = 30 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
      className="adw-seal"
    >
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
