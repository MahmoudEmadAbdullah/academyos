'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tokensToCssVars } from '@/lib/design-tokens';
import type { DesignTokens } from '@/types/platform';
import {
  REORDER_EVENT,
  type ReorderDetail,
  ALIVE_EVERY_MS,
  BLOCK_ATTR,
  PREVIEW_SOURCE,
  SECTION_ATTR,
  isEditorMessage,
  type PreviewPayload,
} from '@academyos/preview-bridge';

const ACTIVE_ATTR = 'data-academyos-active';
const HOVER_ATTR = 'data-academyos-hover';
const FLASH_ATTR = 'data-academyos-flash';
const FLASH_MS = 1100;

const EDITOR_BLUE = '#0568E9';
const INSERT_ZONE = 16;

const SCROLL_GRACE_MS = 4000;

interface ActiveTarget {
  sectionId: string;
  blockId: string | null;
  label: string | null;
}

interface Props {
  dashboardOrigins: string[];
}

export function PreviewBridge({ dashboardOrigins }: Props) {
  const router = useRouter();
  const hovered = useRef<string | null>(null);

  const [active, setActive] = useState<ActiveTarget | null>(null);
  const scrollAt = useRef<number | null>(null);
  const peer = useRef<string | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const insertRef = useRef<HTMLDivElement>(null);
  const insertAt = useRef<{ sectionId: string; after: boolean } | null>(null);
  const postRef = useRef<(message: PreviewPayload) => void>(() => {});
  const placeRef = useRef<() => void>(() => {});

  const originsKey = dashboardOrigins.join(',');

  useEffect(() => {
    if (window.parent === window) return;

    const origins = originsKey.split(',').filter(Boolean);

    const post = (message: PreviewPayload) => {
      const payload = { source: PREVIEW_SOURCE, ...message };
      for (const origin of peer.current ? [peer.current] : origins) {
        window.parent.postMessage(payload, origin);
      }
    };

    const sectionIdFrom = (target: EventTarget | null): string | null => {
      if (!(target instanceof Element)) return null;
      return target.closest(`[${SECTION_ATTR}]`)?.getAttribute(SECTION_ATTR) ?? null;
    };

    postRef.current = post;

    const showInsert = (next: { sectionId: string; after: boolean; y: number } | null) => {
      const line = insertRef.current;
      if (!line) return;
      insertAt.current = next ? { sectionId: next.sectionId, after: next.after } : null;
      line.hidden = !next;
      if (next) line.style.top = `${next.y + window.scrollY}px`;
    };

    const onClick = (event: MouseEvent) => {
      if (insertRef.current?.contains(event.target as Node)) return;

      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (anchor) {
        event.preventDefault();
        post({ type: 'navigate', href: anchor.getAttribute('href') ?? '' });
        return;
      }

      const sectionId = sectionIdFrom(event.target);
      if (sectionId) {
        event.preventDefault();
        const block = (event.target as Element | null)?.closest?.(`[${BLOCK_ATTR}]`);
        const blockId = block?.getAttribute(BLOCK_ATTR) ?? undefined;
        post(blockId ? { type: 'select', sectionId, blockId } : { type: 'select', sectionId });
      }
    };

    const onMove = (event: MouseEvent) => {
      if (insertRef.current?.contains(event.target as Node)) return;

      const sectionId = sectionIdFrom(event.target);

      const box = sectionId
        ? document.querySelector(`[${SECTION_ATTR}="${CSS.escape(sectionId)}"]`)?.firstElementChild?.getBoundingClientRect()
        : null;
      if (sectionId && box && event.clientY - box.top < INSERT_ZONE) showInsert({ sectionId, after: false, y: box.top });
      else if (sectionId && box && box.bottom - event.clientY < INSERT_ZONE) showInsert({ sectionId, after: true, y: box.bottom });
      else showInsert(null);

      if (sectionId === hovered.current) return;
      hovered.current = sectionId;
      post({ type: 'hover', sectionId });
    };

    const onLeave = () => {
      showInsert(null);
      if (hovered.current === null) return;
      hovered.current = null;
      post({ type: 'hover', sectionId: null });
    };

    const onMessage = (event: MessageEvent) => {
      if (!origins.includes(event.origin) || !isEditorMessage(event.data)) return;
      peer.current = event.origin;

      requestAnimationFrame(() => placeRef.current());
      window.setTimeout(() => placeRef.current(), 320);

      if (event.data.type === 'refresh') {
        router.refresh();
        return;
      }

      if (event.data.type === 'reorder') {
        window.dispatchEvent(
          new CustomEvent<ReorderDetail>(REORDER_EVENT, {
            detail: { sectionIds: event.data.sectionIds, activeId: event.data.activeId },
          }),
        );
        return;
      }

      if (event.data.type === 'tokens') {
        const vars = tokensToCssVars(event.data.tokens as DesignTokens);

        for (const [name, value] of Object.entries(vars)) {
          if (typeof value === 'string') {
            document.documentElement.style.setProperty(name, value);
          }
        }
        return;
      }

      if (event.data.type === 'reorderBlocks') {
        const section = document.querySelector(
          `[${SECTION_ATTR}="${CSS.escape(event.data.sectionId)}"]`,
        );
        if (!section) return;

        const nodes = collect(section, BLOCK_ATTR);

        animateMove(nodes, () => reorderSiblings(nodes, event.data.blockIds));
        keepInView(section, BLOCK_ATTR, event.data.activeId);
        return;
      }

      if (event.data.type === 'focus') {
        const { sectionId, blockId } = event.data;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const section = document.querySelector(`[${SECTION_ATTR}="${CSS.escape(sectionId)}"]`);
            const block = blockId ? section?.querySelector(`[${BLOCK_ATTR}="${CSS.escape(blockId)}"]`) : null;
            const target = block ?? section?.firstElementChild;
            if (!(target instanceof HTMLElement)) return;

            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.setAttribute(FLASH_ATTR, '');
            window.setTimeout(() => target.removeAttribute(FLASH_ATTR), FLASH_MS);
          }),
        );
        return;
      }

      if (event.data.type === 'visibility') {
        const element = document.querySelector(
          `[${SECTION_ATTR}="${CSS.escape(event.data.sectionId)}"]`,
        );

        if (element instanceof HTMLElement) element.hidden = !event.data.visible;
        return;
      }

      if (event.data.type === 'highlight') {
        const { sectionId, blockId, label } = event.data;
        setActive(sectionId ? { sectionId, blockId: blockId ?? null, label: label ?? null } : null);
        scrollAt.current = sectionId ? Date.now() : null;
        return;
      }

      if (event.data.type === 'hover') {
        document
          .querySelectorAll(`[${HOVER_ATTR}]`)
          .forEach((element) => element.removeAttribute(HOVER_ATTR));

        const { sectionId } = event.data;
        if (!sectionId) return;

        document
          .querySelector(`[${SECTION_ATTR}="${CSS.escape(sectionId)}"]`)
          ?.setAttribute(HOVER_ATTR, '');
      }
    };

    let frameRequest = 0;
    const onLayout = () => {
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => placeRef.current());
    };
    const resize = new ResizeObserver(onLayout);
    resize.observe(document.body);

    window.addEventListener('scroll', onLayout, { passive: true });
    window.addEventListener('resize', onLayout);
    document.addEventListener('click', onClick, true);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('message', onMessage);

    post({
      type: 'ready',
      sections: [...document.querySelectorAll(`[${SECTION_ATTR}]`)].map((element) => ({
        id: element.getAttribute(SECTION_ATTR) ?? '',
        widget: element.getAttribute('data-academyos-widget') ?? '',
        visible: !element.hasAttribute('hidden'),
      })),
    });

    const heartbeat = setInterval(() => post({ type: 'alive' }), ALIVE_EVERY_MS);

    return () => {
      clearInterval(heartbeat);
      cancelAnimationFrame(frameRequest);
      resize.disconnect();
      window.removeEventListener('scroll', onLayout);
      window.removeEventListener('resize', onLayout);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('message', onMessage);
    };
  }, [originsKey, router]);

  useEffect(() => {
    document
      .querySelectorAll(`[${ACTIVE_ATTR}]`)
      .forEach((element) => element.removeAttribute(ACTIVE_ATTR));

    placeRef.current = () => {
      const frame = frameRef.current;
      if (!frame) return;

      const section = active ? document.querySelector(`[${SECTION_ATTR}="${CSS.escape(active.sectionId)}"]`) : null;
      const block = active?.blockId ? section?.querySelector(`[${BLOCK_ATTR}="${CSS.escape(active.blockId)}"]`) : null;
      const box = (block ?? section?.firstElementChild)?.getBoundingClientRect();

      if (!box || (!box.width && !box.height)) {
        frame.hidden = true;
        return;
      }

      const pad = block ? 3 : 0;
      frame.hidden = false;
      frame.style.top = `${box.top + window.scrollY - pad}px`;
      frame.style.left = `${box.left + window.scrollX - pad}px`;
      frame.style.width = `${box.width + pad * 2}px`;
      frame.style.height = `${box.height + pad * 2}px`;
      const cover = topCover(block ?? section?.firstElementChild ?? null);
      const hiddenTop = Math.max(0, cover - (box.top - pad));
      frame.style.clipPath = hiddenTop ? `inset(${hiddenTop}px -8px -8px -8px)` : '';

      frame.toggleAttribute('data-inside', box.top < cover + 28);
      frame.style.setProperty('--academyos-tag', `${hiddenTop}px`);
    };
    placeRef.current();

    if (!active) return;

    const section = document.querySelector(`[${SECTION_ATTR}="${CSS.escape(active.sectionId)}"]`);
    if (!section) return;

    const block = active.blockId
      ? section.querySelector(`[${BLOCK_ATTR}="${CSS.escape(active.blockId)}"]`)
      : null;

    (block ?? section).setAttribute(ACTIVE_ATTR, '');

    if (scrollAt.current === null) return;
    if (Date.now() - scrollAt.current > SCROLL_GRACE_MS) {
      scrollAt.current = null;
      return;
    }

    const target = block ?? section.firstElementChild;
    if (!target) return;

    scrollAt.current = null;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  return (
    <>
      <PreviewStyles />
      <div ref={frameRef} className="academyos-frame" hidden aria-hidden="true">
        {active?.label && <span className="academyos-frame__tag">{active.label}</span>}
        <i /><i /><i /><i />
      </div>
      <div ref={insertRef} className="academyos-insert" hidden>
        <button
          type="button"
          aria-label="+"
          onClick={() => {
            if (insertAt.current) postRef.current({ type: 'insert', ...insertAt.current });
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </>
  );
}

function topCover(target: Element | null): number {
  let node = document.elementFromPoint(window.innerWidth / 2, 1);

  for (; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const position = getComputedStyle(node).position;
    if (position !== 'sticky' && position !== 'fixed') continue;
    if (target && (node === target || node.contains(target) || target.contains(node))) return 0;

    const box = node.getBoundingClientRect();
    return box.top <= 1 ? Math.max(0, box.bottom) : 0;
  }
  return 0;
}

const OURS = new WeakMap<Element, Animation>();

const MOVE_MS = 180;

function animateMove(nodes: Map<string, Element>, move: () => void): void {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (reduced) {
    move();
    return;
  }

  const boxes = new Map<Element, DOMRect>();

  for (const node of nodes.values()) {
    const target = node.hasAttribute(SECTION_ATTR) ? node.firstElementChild : node;
    if (target) boxes.set(target, target.getBoundingClientRect());
  }

  move();

  for (const [target, before] of boxes) {
    const after = target.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;

    if (!dx && !dy) continue;

    OURS.get(target)?.cancel();

    const animation = target.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: MOVE_MS, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );

    OURS.set(target, animation);
  }
}

function collect(root: Document | Element, attribute: string): Map<string, Element> {
  return new Map(
    [...root.querySelectorAll(`[${attribute}]`)].map((element) => [
      element.getAttribute(attribute) ?? '',
      element,
    ]),
  );
}

function reorderSiblings(nodes: Map<string, Element>, order: string[]): void {
  const first: Element | undefined = nodes.values().next().value;
  const parent = first?.parentElement;
  if (!first || !parent) return;

  let anchor: ChildNode | null = first.previousSibling;

  for (const id of order) {
    const node = nodes.get(id);
    if (!node) continue;

    const reference = anchor ? anchor.nextSibling : parent.firstChild;
    if (reference !== node) parent.insertBefore(node, reference);
    anchor = node;
  }
}

function keepInView(
  root: Document | Element,
  attribute: string,
  activeId?: string,
): void {
  if (!activeId) return;

  const node = root.querySelector(`[${attribute}="${CSS.escape(activeId)}"]`);
  const target = attribute === SECTION_ATTR ? node?.firstElementChild : node;

  target?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
}

function PreviewStyles() {
  return (
    <style>{`
      [${SECTION_ATTR}] { display: contents; }

      [${SECTION_ATTR}][hidden] { display: none; }
      [${SECTION_ATTR}] > * { cursor: pointer; }
      [${SECTION_ATTR}]:hover > *,
      [${SECTION_ATTR}][${HOVER_ATTR}] > * {
        outline: 2px solid color-mix(in srgb, ${EDITOR_BLUE} 45%, transparent);
        outline-offset: -2px;
      }
      [${FLASH_ATTR}] {
        animation: academyos-flash ${FLASH_MS}ms ease-out;
      }
      @keyframes academyos-flash {
        0%, 35% { box-shadow: 0 0 0 3px var(--color-primary, #0e6f68), 0 18px 44px -18px color-mix(in srgb, var(--color-primary, #0e6f68) 60%, transparent); }
        100% { box-shadow: 0 0 0 0 transparent; }
      }
      .academyos-frame {
        position: absolute;
        z-index: 2147483000;
        box-sizing: border-box;
        border: 2px solid ${EDITOR_BLUE};
        border-radius: 3px;
        pointer-events: none;
        transition: top .16s ease, left .16s ease, width .16s ease, height .16s ease;
      }
      .academyos-frame[hidden], .academyos-insert[hidden] { display: none; }
      .academyos-frame > i {
        position: absolute;
        width: 9px;
        height: 9px;
        box-sizing: border-box;
        border: 2px solid ${EDITOR_BLUE};
        border-radius: 3px;
        background: #fff;
      }
      .academyos-frame > i:nth-of-type(1) { top: -5px; left: -5px; }
      .academyos-frame > i:nth-of-type(2) { top: -5px; right: -5px; }
      .academyos-frame > i:nth-of-type(3) { bottom: -5px; left: -5px; }
      .academyos-frame > i:nth-of-type(4) { bottom: -5px; right: -5px; }
      .academyos-frame__tag {
        position: absolute;
        inset-inline-start: 8px;
        bottom: 100%;
        max-width: 60%;
        overflow: hidden;
        padding: 2px 10px;
        border-radius: 7px 7px 0 0;
        background: ${EDITOR_BLUE};
        color: #fff;
        font: 500 12px/1.6 system-ui, sans-serif;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .academyos-frame[data-inside] .academyos-frame__tag {
        top: var(--academyos-tag, 0px);
        bottom: auto;
        border-radius: 0 0 7px 7px;
      }

      .academyos-insert {
        position: absolute;
        z-index: 2147483001;
        inset-inline: 0;
        height: 0;
        border-top: 2px solid ${EDITOR_BLUE};
        pointer-events: none;
      }
      .academyos-insert > button {
        position: absolute;
        top: -14px;
        left: calc(50% - 13px);
        display: grid;
        place-items: center;
        width: 26px;
        height: 26px;
        padding: 0;
        border: 2px solid #fff;
        border-radius: 50%;
        background: ${EDITOR_BLUE};
        color: #fff;
        cursor: pointer;
        pointer-events: auto;
        box-shadow: 0 6px 16px rgb(5 104 233 / .4);
        transition: transform .15s ease;
      }
      .academyos-insert > button:hover { transform: scale(1.15); }
      @media (prefers-reduced-motion: reduce) {
        .academyos-frame, .academyos-insert > button { transition: none; }
      }
      @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
    `}</style>
  );
}
