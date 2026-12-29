import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Bell, Seal, type SealTone } from './_art';
import { GLYPH_NAMES, Glyph, type GlyphName } from './_icons';
import { Action, Eyebrow, Marked } from './_shared';
import { gradeItems, openStage } from './GradePicker';

interface HeroSettings {
  gradeSource?: string;
  openStage?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondLabel?: string;
  secondHref?: string;
  pickerLabel?: string;
  activeStage?: string;
  image?: string;
  nextTag?: string;
  nextTitle?: string;
  nextNote?: string;
  nextLive?: boolean;
  align?: string;
}

interface StatBlock {
  value?: string;
  label?: string;
}
interface PointBlock {
  label?: string;
  icon?: string;
}

const SEAL_TONES: SealTone[] = ['sun', 'white', 'p'];

export function Hero({ section, settings, blocks, platform }: WidgetProps<HeroSettings>) {
  if (settings.align === 'center') {
    return (
      <section className="hsd-pagehead" data-band="ink">
        <span className="hsd-timegrid hsd-pagehead__grid" aria-hidden="true" />
        <div className="hsa-container hsd-pagehead__in">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p>{settings.subtitle}</p> : null}
          <div className="hsd-hero__ctas">
            <Action label={settings.buttonLabel} href={settings.buttonHref || '/courses'} variant="sun" />
          </div>
        </div>
      </section>
    );
  }

  const of = <T,>(type: string) => blocks.filter((block) => block.type === type) as (Block & { settings: T })[];
  const stats = of<StatBlock>('stat').filter((block) => block.settings.value).slice(0, 3);
  const grades = gradeItems({ ...section, resolved: section.resolved ? { categories: section.resolved.grades } : null }, blocks, {
    source: settings.gradeSource,
    showCount: false,
    locale: platform.locale,
  });
  const points = of<PointBlock>('point').filter((block) => block.settings.label).slice(0, 4);
  const stages = [...new Set(grades.map((grade) => grade.stage))].slice(0, 4);
  const active = Math.max(0, openStage(stages, settings.activeStage, grades, settings.openStage));
  const group = `hsd-stage-${section.id}`;

  return (
    <section className="hsd-hero" data-band="ink">
      <span className="hsd-timegrid hsd-hero__grid" aria-hidden="true" />
      <div className="hsa-container hsd-hero__in">
        <div className="hsd-hero__text">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p className="hsd-hero__lead">{settings.subtitle}</p> : null}
          <div className="hsd-hero__ctas">
            <Action label={settings.buttonLabel} href={settings.buttonHref} variant="sun" />
            <Action label={settings.secondLabel} href={settings.secondHref} variant="glass" />
          </div>

          {grades.length ? (
            <div className="hsd-picker">
              {settings.pickerLabel ? (
                <p className="hsd-picker__label">
                  <Glyph name="cal" size={16} />
                  {settings.pickerLabel}
                </p>
              ) : null}
              {stages.length > 1 ? (
                <div className="hsd-picker__stages" role="radiogroup">
                  {stages.map((stage, index) => (
                    <label key={stage || index}>
                      <input type="radio" name={group} value={index} defaultChecked={index === active} />
                      <span>{stage}</span>
                    </label>
                  ))}
                </div>
              ) : null}
              {stages.map((stage, index) => (
                <div key={stage || index} className="hsd-picker__grades" data-stage={index} data-solo={stages.length === 1 ? '' : undefined}>
                  {grades
                    .filter((grade) => grade.stage === stage)
                    .map((grade) => (
                      <SmartLink key={grade.id} href={grade.href} data-academyos-block={grade.block}>
                        {grade.short}
                      </SmartLink>
                    ))}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="hsd-hero__art">
          <span className="hsd-portrait">
            {settings.image ? <SafeImage src={settings.image} alt="" width={520} height={720} priority sizes="(max-width: 760px) 64vw, 440px" /> : null}
          </span>
          {stats.map((block, index) => (
            <span key={block.id} data-academyos-block={block.id} className={`hsd-hero__seal hsd-hero__seal--${index + 1}`}>
              <Seal big={block.settings.value} small={block.settings.label} tone={SEAL_TONES[index]} />
            </span>
          ))}
          {settings.nextTitle ? (
            <div className="hsd-nextup">
              {settings.nextTag ? (
                <p className="hsd-nextup__top">
                  <Bell live={settings.nextLive !== false} />
                  {settings.nextTag}
                </p>
              ) : null}
              <b>{settings.nextTitle}</b>
              {settings.nextNote ? <small>{settings.nextNote}</small> : null}
            </div>
          ) : null}
        </div>
      </div>

      {points.length ? (
        <div className="hsd-strip">
          <div className="hsa-container hsd-strip__row" style={{ '--cols': points.length } as React.CSSProperties}>
            {points.map((block) => {
              const icon = GLYPH_NAMES.includes(block.settings.icon as GlyphName) ? (block.settings.icon as GlyphName) : 'check';
              return (
                <div key={block.id} data-academyos-block={block.id}>
                  <Glyph name={icon} size={24} />
                  {block.settings.label}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
