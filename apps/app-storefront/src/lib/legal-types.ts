export interface StoreLegalPage {
  key: string;
  title: string;
  headline: string;
  lead: string;
  sections: { id: string; title: string; body: string }[];
  updatedAt: string;
}

export type LegalBlock = { kind: 'p'; text: string } | { kind: 'list'; items: string[] };

export function legalBlocks(body: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  for (const chunk of body.replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    let paragraph: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ kind: 'p', text: paragraph.join('\n') });
      paragraph = [];
    };
    for (const raw of chunk.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const item = /^[-–•]\s+(.*)$/.exec(line);
      if (item) {
        flush();
        const last = blocks[blocks.length - 1];
        if (last?.kind === 'list') last.items.push(item[1]);
        else blocks.push({ kind: 'list', items: [item[1]] });
      } else {
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
}
