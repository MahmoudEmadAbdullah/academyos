import type { WidgetProps } from '@/types/theme';
import { PathBall } from './PathBall';
import { Marble } from './_art';
import { Heading, Section } from './_shared';

interface PathSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
}

interface StopBlock {
  title?: string;
  text?: string;
}

const PATH = 'M1190 140C1090 40 960 40 880 140S700 300 610 190 470 30 370 130 190 300 40 170';
const SLOTS = [
  { start: 14, top: 42 },
  { start: 39, top: 2 },
  { start: 61, top: 42 },
  { start: 85, top: 2 },
];

export function CarvedPath({ settings, blocks }: WidgetProps<PathSettings>) {
  if (!blocks.length) return null;
  const stops = blocks.filter((block) => (block.settings as StopBlock).title);
  const onTrack = stops.length === 4;

  return (
    <Section background={settings.background} className="nqd-path-wrap">
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />

      {onTrack ? (
        <div className="nqd-path">
          <svg viewBox="0 0 1240 330" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="nqd-path-fill" gradientUnits="userSpaceOnUse" x1="1240" x2="0" y1="0" y2="0">
                <stop stopColor="var(--d3)" />
                <stop offset="1" stopColor="var(--d7)" />
              </linearGradient>
            </defs>
            <path className="nqd-path__lip" d={PATH} stroke="#fff" strokeWidth="26" strokeLinecap="round" transform="translate(0 2)" />
            <path className="nqd-path__bed" d={PATH} strokeWidth="24" strokeLinecap="round" />
            <path className="nqd-path__shade" d={PATH} strokeWidth="13" strokeLinecap="round" transform="translate(0 -6)" />
            <PathBall path={PATH} />
          </svg>
          {stops.map((block, index) => {
            const stop = block.settings as StopBlock;
            return (
              <div key={block.id} data-academyos-block={block.id} className="nqd-path__stop" style={{ insetInlineStart: `${SLOTS[index].start}%`, insetBlockStart: `${SLOTS[index].top}%` }}>
                <h3>{stop.title}</h3>
                {stop.text ? <p>{stop.text}</p> : null}
              </div>
            );
          })}
        </div>
      ) : null}

      <ol className="nqd-pathlist" data-always={onTrack ? undefined : ''}>
        {stops.map((block, index) => {
          const stop = block.settings as StopBlock;
          return (
            <li key={block.id} {...(onTrack ? {} : { 'data-academyos-block': block.id })}>
              <Marble off={index > 1} />
              <div>
                <b>{stop.title}</b>
                {stop.text ? <p>{stop.text}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
