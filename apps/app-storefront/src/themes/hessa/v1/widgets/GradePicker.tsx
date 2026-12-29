import { SmartLink } from '@/components/SmartLink';
import { gradeRows, liveCategories } from '@/lib/category-types';
import { formatFor } from '@/lib/i18n/format';
import { getMessages } from '@/lib/i18n';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { subject } from './_art';
import { Chevron, Heading, More, Section } from './_shared';

interface GradePickerSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  activeStage?: string;
  openStage?: string;
  source?: string;
  showCount?: boolean;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

interface GradeBlock {
  stage?: string;
  number?: string;
  label?: string;
  note?: string;
  href?: string;
}

export interface GradeItem {
  id: string;
  stageId?: string;
  stage: string;
  label: string;
  short: string;
  number?: string;
  note?: string;
  href: string;
  block?: string;
}

const MAX_STAGES = 4;

export function gradeItems(section: WidgetProps['section'], blocks: Block[], options: { source?: string; showCount?: boolean; locale: string }): GradeItem[] {
  const live = options.source === 'manual' ? [] : liveCategories(section.resolved);
  if (live.length) {
    const m = getMessages(options.locale);
    const digits = formatFor(options.locale === 'en' ? 'en' : 'ar').number;
    return gradeRows(live.slice(0, MAX_STAGES)).map((row) => ({
      id: row.id,
      stageId: row.stageId,
      stage: row.stage,
      label: row.label,
      short: row.short,
      number: digits(row.order),
      note: options.showCount === false ? undefined : m.categories.courses(row.courses),
      href: row.href,
    }));
  }
  return (blocks.filter((block) => block.type === 'grade' && (block.settings as GradeBlock).label) as (Block & { settings: GradeBlock })[]).map((block) => ({
    id: block.id,
    stage: block.settings.stage?.trim() || '',
    label: block.settings.label ?? '',
    short: block.settings.label ?? '',
    number: block.settings.number,
    note: block.settings.note,
    href: block.settings.href || '/courses',
    block: block.id,
  }));
}

export function GradePicker({ section, settings, blocks, platform }: WidgetProps<GradePickerSettings>) {
  const grades = gradeItems(section, blocks, { source: settings.source, showCount: settings.showCount, locale: platform.locale });
  if (!grades.length) return null;

  return (
    <Section background={settings.background ?? 'tint'}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<More label={settings.buttonLabel} href={settings.buttonHref} />}
      />
      <GradeBoard id={section.id} grades={grades} activeStage={settings.activeStage} openStage={settings.openStage} />
    </Section>
  );
}

export function openStage(stages: string[], wanted: string | undefined, grades: readonly GradeItem[] = [], openId?: string): number {
  const picked = openId ? grades.find((grade) => grade.stageId === openId || grade.id === openId) : undefined;
  if (picked) return stages.indexOf(picked.stage);
  const key = wanted?.trim();
  if (!key) return 0;
  const exact = stages.indexOf(key);
  return exact !== -1 ? exact : stages.findIndex((stage) => stage.includes(key) || key.includes(stage));
}

export function GradeBoard({ id, grades, activeStage, openStage: openId }: { id: string; grades: GradeItem[]; activeStage?: string; openStage?: string }) {
  const stages = [...new Set(grades.map((grade) => grade.stage))].slice(0, MAX_STAGES);
  const active = Math.max(0, openStage(stages, activeStage, grades, openId));
  const group = `hsd-grades-${id}`;

  return (
    <div className="hsd-gradepick">
      {stages.length > 1 ? (
        <div className="hsd-stages" role="radiogroup">
          {stages.map((stage, index) => (
            <label key={stage || index}>
              <input type="radio" name={group} value={index} defaultChecked={index === active} />
              <span>{stage}</span>
            </label>
          ))}
        </div>
      ) : null}
      {stages.map((stage, index) => (
        <div key={stage || index} className="hsd-grades" data-stage={index} data-solo={stages.length === 1 ? '' : undefined}>
          {grades
            .filter((grade) => grade.stage === stage)
            .map((grade, order) => (
              <SmartLink key={grade.id} href={grade.href} className="hsd-grade hsd-period" style={subject(order * 2)} data-academyos-block={grade.block}>
                {grade.number ? <span className="hsd-grade__num">{grade.number}</span> : null}
                <span>
                  <b>{grade.label}</b>
                  {grade.note ? <small>{grade.note}</small> : null}
                </span>
                <Chevron size={18} />
              </SmartLink>
            ))}
        </div>
      ))}
    </div>
  );
}
