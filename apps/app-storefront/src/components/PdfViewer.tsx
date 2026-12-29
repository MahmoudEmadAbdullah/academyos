'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';

// Copy of the pdfjs-dist worker; copy it again after every pdfjs-dist upgrade.
const WORKER_SRC = '/pdfjs/pdf.worker.min.mjs';

const MAX_PIXEL_RATIO = 2;

type State = 'loading' | 'ready' | 'failed' | 'denied';

interface PdfPage {
  getViewport(options: { scale: number }): { width: number; height: number };
  render(options: { canvas: HTMLCanvasElement; canvasContext: CanvasRenderingContext2D; viewport: unknown }): { promise: Promise<void> };
}
interface PdfDocument {
  numPages: number;
  getPage(number: number): Promise<PdfPage>;
  destroy(): Promise<void>;
}

export function PdfViewer({ src, title }: { src: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('loading');
  const { m } = useI18n();
  const [pages, setPages] = useState(0);

  useEffect(() => {
    const root = host.current;
    if (!root) return;

    let cancelled = false;
    let doc: PdfDocument | null = null;
    let observer: IntersectionObserver | null = null;

    (async () => {
      const response = await fetch(src, { cache: 'no-store' });
      if (!response.ok || !(response.headers.get('content-type') ?? '').includes('application/pdf')) {
        if (!cancelled) setState(response.status === 422 ? 'failed' : 'denied');
        return;
      }
      const data = new Uint8Array(await response.arrayBuffer());

      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = WORKER_SRC;

      doc = (await pdfjs.getDocument({ data }).promise) as unknown as PdfDocument;
      if (cancelled) return void doc.destroy();

      const first = await doc.getPage(1);
      const base = first.getViewport({ scale: 1 });
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

      root.replaceChildren();
      const rendered = new Set<number>();

      const draw = async (holder: HTMLElement, number: number) => {
        if (rendered.has(number) || !doc) return;
        rendered.add(number);

        const page = number === 1 ? first : await doc.getPage(number);
        const natural = page.getViewport({ scale: 1 });
        const scale = (holder.clientWidth / natural.width) * ratio;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        holder.style.aspectRatio = `${natural.width} / ${natural.height}`;

        const context = canvas.getContext('2d');
        if (!context) return;
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        if (!cancelled) holder.replaceChildren(canvas);
      };

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const holder = entry.target as HTMLElement;
            void draw(holder, Number(holder.dataset.page));
          }
        },
        { rootMargin: '800px 0px' },
      );

      for (let number = 1; number <= doc.numPages; number += 1) {
        const holder = document.createElement('div');
        holder.className = 'sc-pdf__page';
        holder.dataset.page = String(number);
        holder.style.aspectRatio = `${base.width} / ${base.height}`;
        holder.setAttribute('role', 'img');
        holder.setAttribute('aria-label', m.lesson.pdfPage(number, doc.numPages));
        root.append(holder);
        observer.observe(holder);
      }

      setPages(doc.numPages);
      setState('ready');
    })().catch(() => {
      if (!cancelled) setState('failed');
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      void doc?.destroy();
    };
  }, [src, m]);

  return (
    <section className="sc-pdf" aria-label={title} data-state={state}>
      {state === 'ready' ? (
        <p className="sc-pdf__meta">{m.lesson.pdfMeta(pages)}</p>
      ) : null}

      {state === 'loading' ? (
        <p className="sc-pdf__status" role="status">
          {m.lesson.pdfLoading}
        </p>
      ) : null}
      {state === 'failed' ? (
        <p className="sc-pdf__status" role="alert">
          {m.lesson.pdfFailed}
        </p>
      ) : null}
      {state === 'denied' ? (
        <p className="sc-pdf__status" role="alert">
          {m.lesson.pdfMissing}
        </p>
      ) : null}

      <div ref={host} className="sc-pdf__pages" onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()} />
    </section>
  );
}
