import type { ReactNode } from 'react';

export function FormattedText({ text, className }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];

  const flushList = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`l${blocks.length}`}>
        {list.map((item, index) => (
          <li key={index}>{inline(item)}</li>
        ))}
      </ul>,
    );
    list = [];
  };

  for (const raw of normalize(text).split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushList();
      continue;
    }
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      continue;
    }
    flushList();
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    blocks.push(
      heading ? <h3 key={blocks.length}>{inline(heading[1])}</h3> : <p key={blocks.length}>{inline(line)}</p>,
    );
  }
  flushList();

  return <div className={className}>{blocks}</div>;
}

export function excerpt(text: string, max = 200): string {
  const plain = normalize(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^#{1,6}\s/.test(line))
    .map((line) => line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, ''))
    .join(' ');
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : max).trim()}…`;
}

const normalize = (text: string): string =>
  text
    .replace(/\r\n/g, '\n')
    .replace(/\s+(#{1,6}\s)/g, '\n$1')
    .replace(/([.:!؟]|\*\*)\s+-\s+(?=\S)/g, '$1\n- ');

function inline(text: string): ReactNode[] {
  return text.split(/\*\*([^*]+)\*\*/g).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));
}
