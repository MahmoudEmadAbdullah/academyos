import type { LegalBlock } from '@/lib/legal-types';

export function LegalBlocks({ blocks, className }: { blocks: LegalBlock[]; className?: string }) {
  return (
    <div className={className}>
      {blocks.map((block, index) =>
        block.kind === 'p' ? (
          <p key={index}>{block.text}</p>
        ) : (
          <ul key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
