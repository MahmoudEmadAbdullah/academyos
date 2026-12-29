'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REORDER_EVENT, SECTION_ATTR, type ReorderDetail } from '@academyos/preview-bridge';

const MOVE_MS = 180;

export function PreviewSectionList({ items }: { items: { id: string; node: React.ReactNode }[] }) {
  const ids = items.map((item) => item.id);
  const serverKey = ids.join('|');
  const [local, setLocal] = useState<string[] | null>(null);

  if (local && (local.join('|') === serverKey || !sameSet(local, ids))) setLocal(null);

  const before = useRef<{ boxes: Map<Element, DOMRect>; activeId?: string } | null>(null);

  useEffect(() => {
    const current = serverKey.split('|').filter(Boolean);

    const onReorder = (event: Event) => {
      const { sectionIds, activeId } = (event as CustomEvent<ReorderDetail>).detail;
      if (!sameSet(sectionIds, current)) return;

      const boxes = new Map<Element, DOMRect>();
      for (const id of sectionIds) {
        const target = sectionNode(id)?.firstElementChild;
        if (target) boxes.set(target, target.getBoundingClientRect());
      }
      before.current = { boxes, activeId };
      setLocal(sectionIds);
    };

    window.addEventListener(REORDER_EVENT, onReorder);
    return () => window.removeEventListener(REORDER_EVENT, onReorder);
  }, [serverKey]);

  useLayoutEffect(() => {
    const pending = before.current;
    if (!pending) return;
    before.current = null;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      for (const [target, box] of pending.boxes) {
        if (!target.isConnected) continue;
        const after = target.getBoundingClientRect();
        const dy = box.top - after.top;
        const dx = box.left - after.left;
        if (!dx && !dy) continue;
        target.getAnimations().forEach((animation) => animation.cancel());
        target.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
          duration: MOVE_MS,
          easing: 'cubic-bezier(.2, .8, .2, 1)',
        });
      }
    }

    if (pending.activeId) sectionNode(pending.activeId)?.firstElementChild?.scrollIntoView({ block: 'nearest' });
  });

  const byId = new Map(items.map((item) => [item.id, item.node]));
  const order = local ?? ids;

  return (
    <>
      {order.map((id) => (
        <Fragment key={id}>{byId.get(id)}</Fragment>
      ))}
    </>
  );
}

const sectionNode = (id: string) => document.querySelector(`[${SECTION_ATTR}="${CSS.escape(id)}"]`);

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(b);
  return a.every((id) => set.has(id));
}
