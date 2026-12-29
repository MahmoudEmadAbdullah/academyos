import type { WidgetProps } from '@/types/theme';
import { DepthSwitch, type DepthItem } from './DepthSwitch';
import { Groove, Marble, Portal, hashOf } from './_art';
import { Eyebrow, Marked, Section } from './_shared';

interface DepthSettings {
  eyebrow?: string;
  title?: string;
  background?: string;
}

interface DepthBlock {
  kind?: string;
  title?: string;
  text?: string;
  uiTitle?: string;
  uiNote?: string;
  uiValue?: string;
  option1?: string;
  option2?: string;
  option3?: string;
}

function Mini({ tile }: { tile: DepthBlock }) {
  if (tile.kind === 'streak') {
    return (
      <div className="nqd-mini">
        <p className="nqd-mini__row">
          <b>{tile.uiTitle}</b>
          {tile.uiValue ? <span className="nqd-tag nqd-tag--on">{tile.uiValue}</span> : null}
        </p>
        <span className="nqd-week">
          {[1, 1, 1, 1, 1, 0, 0].map((lit, index) => (
            <Marble key={index} off={!lit} />
          ))}
        </span>
      </div>
    );
  }
  if (tile.kind === 'exam') {
    const options = [tile.option1, tile.option2, tile.option3].filter(Boolean);
    return (
      <div className="nqd-mini">
        <h4>{tile.uiTitle}</h4>
        {options.map((option, index) => (
          <span key={option} className="nqd-opt" data-on={index === 1 || undefined} dir="auto">
            {option}
          </span>
        ))}
      </div>
    );
  }
  if (tile.kind === 'certificate') {
    return (
      <div className="nqd-mini nqd-mini--center">
        <p className="nqd-muted">{tile.uiNote}</p>
        <h4>{tile.uiTitle}</h4>
        {tile.uiValue ? (
          <p className="nqd-muted" dir="ltr">
            {tile.uiValue}
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <div className="nqd-mini">
      <p className="nqd-mini__row">
        <b>{tile.uiTitle}</b>
        {tile.uiValue ? <span className="nqd-tag">{tile.uiValue}</span> : null}
      </p>
      {tile.uiNote ? <p className="nqd-muted">{tile.uiNote}</p> : null}
      <Groove percent={64} />
    </div>
  );
}

export function DepthFeatures({ settings, blocks }: WidgetProps<DepthSettings>) {
  const tiles = blocks.filter((block) => (block.settings as DepthBlock).title);
  if (!tiles.length) return null;

  const items: DepthItem[] = tiles.map((block) => {
    const tile = block.settings as DepthBlock;
    return {
      id: block.id,
      title: tile.title ?? '',
      text: tile.text,
      pit: (
        <>
          <Portal w={660} h={580} seed={hashOf(block.id)} rings={7} rx={0.475} ry={0.475} core={0.66} drift={[0.02, 0.02]} sq={2.6} wobble={0.07} start={2} points={40} />
          <span className="nqd-depth__ui">
            <Mini tile={tile} />
          </span>
        </>
      ),
    };
  });

  return (
    <Section background={settings.background}>
      <DepthSwitch
        items={items}
        head={
          <>
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            {settings.title ? (
              <h2 className="nqs-heading__title">
                <Marked text={settings.title} />
              </h2>
            ) : null}
          </>
        }
      />
    </Section>
  );
}
