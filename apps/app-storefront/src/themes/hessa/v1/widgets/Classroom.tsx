import { SafeImage } from '@/components/SafeImage';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Bell, Slots, latinDigits, subject } from './_art';
import { Glyph, type GlyphName } from './_icons';
import { Heading, Play, Section, cx } from './_shared';

interface ClassroomSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  background?: string;
}

type Art = 'lessons' | 'exam' | 'practice' | 'guardian' | 'schedule' | 'certificate';

interface RoomBlock {
  art?: Art;
  title?: string;
  text?: string;
  image?: string;
  uiTitle?: string;
  uiNote?: string;
  uiValue?: string;
  option1?: string;
  option2?: string;
  option3?: string;
}

const ICON: Record<Art, GlyphName> = { lessons: 'live', exam: 'exam', practice: 'spark', guardian: 'family', schedule: 'cal', certificate: 'award' };

function Bold({ text }: { text: string }) {
  return <>{text.split(/\[([^\]]+)\]/g).map((part, index) => (index % 2 ? <b key={index}>{part}</b> : part))}</>;
}

function Mini({ room }: { room: RoomBlock }) {
  switch (room.art) {
    case 'lessons':
      return (
        <span className="hsd-player">
          {room.image ? <SafeImage src={room.image} alt="" width={640} height={400} sizes="(max-width: 760px) 90vw, 440px" /> : null}
          {room.uiNote ? (
            <span className="hsd-player__tag">
              <Bell live />
              {room.uiNote}
            </span>
          ) : null}
          {room.uiValue ? (
            <span className="hsd-player__mark" dir="ltr">
              {room.uiValue}
            </span>
          ) : null}
          <span className="hsd-player__play">
            <Play size={56} />
          </span>
          <span className="hsd-player__bar">
            <Slots total={12} done={7} now={7} />
          </span>
        </span>
      );
    case 'exam':
      return (
        <span className="hsd-opts">
          {[room.option1, room.option2, room.option3].map((option, index) =>
            option ? (
              <span key={index} className={cx('hsd-opt', index === 1 && 'hsd-opt--ok')}>
                {option}
                {index === 1 ? <Glyph name="check" size={16} /> : null}
              </span>
            ) : null,
          )}
        </span>
      );
    case 'practice': {
      const days = (room.uiTitle ?? '').split(/\s+/).filter(Boolean).slice(0, 7);
      const done = Math.min(days.length, Number(latinDigits(String(room.uiValue ?? ''))) || 0);
      return (
        <span className="hsd-streak">
          {days.map((day, index) => (
            <span key={index}>
              <i className={index < done ? 'on' : undefined}>{index < done ? <Glyph name="check" size={16} /> : null}</i>
              {day}
            </span>
          ))}
        </span>
      );
    }
    case 'guardian':
      return room.uiTitle ? (
        <span className="hsd-wa">
          <span className="hsd-wa__msg">
            <Bold text={room.uiTitle} />
            {room.uiNote ? <small>{room.uiNote}</small> : null}
          </span>
        </span>
      ) : null;
    case 'certificate':
      return (
        <span className="hsd-minicert">
          {room.uiNote ? <small>{room.uiNote}</small> : null}
          {room.uiTitle ? <b>{room.uiTitle}</b> : null}
          {room.uiValue ? <small dir="ltr">{room.uiValue}</small> : null}
        </span>
      );
    default:
      return room.uiTitle ? (
        <span className="hsd-period hsd-minislot" style={subject(4)}>
          <b>{room.uiTitle}</b>
          {room.uiNote ? <small>{room.uiNote}</small> : null}
        </span>
      ) : null;
  }
}

export function Classroom({ settings, blocks }: WidgetProps<ClassroomSettings>) {
  const rooms = blocks.filter((block) => block.type === 'room' && (block.settings as RoomBlock).title) as (Block & { settings: RoomBlock })[];
  if (!rooms.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div className="hsd-room" data-count={rooms.length}>
        {rooms.map((block, index) => {
          const room = block.settings;
          const art = room.art && ICON[room.art] ? room.art : 'schedule';
          return (
            <article key={block.id} data-academyos-block={block.id} className={cx('hsd-room__tile', index === 0 && 'hsd-room__tile--big', index === 3 && 'hsd-room__tile--wide')} style={subject(index)}>
              <div className="hsd-room__text">
                <h3>
                  <Glyph name={ICON[art]} size={24} />
                  {room.title}
                </h3>
                {room.text ? <p>{room.text}</p> : null}
              </div>
              <div className="hsd-room__mini">
                <Mini room={{ ...room, art }} />
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
