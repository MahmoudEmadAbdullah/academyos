'use client';

import { useState } from 'react';
import { PdfViewer } from '@/components/PdfViewer';

export function AttachmentRow({
  href,
  name,
  kind,
  size,
  pdf,
  labels,
}: {
  href: string;
  name: string;
  kind: string;
  size: string;
  pdf: boolean;
  labels: { view: string; hide: string; download: string };
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="sc-lfiles__item" data-open={open || undefined}>
      <div className="sc-lfiles__row">
        <span className="sc-lfiles__kind">{kind}</span>
        <span className="sc-lfiles__name" dir="auto">
          {name}
        </span>
        <span className="sc-lfiles__size">{size}</span>
        {pdf ? (
          <button type="button" className="sc-lfiles__action" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? labels.hide : labels.view}
          </button>
        ) : (
          <a className="sc-lfiles__action" href={href} target="_blank" rel="noopener noreferrer">
            {labels.download}
          </a>
        )}
      </div>
      {pdf && open ? (
        <div className="sc-lfiles__viewer">
          <PdfViewer src={href} title={name} />
        </div>
      ) : null}
    </li>
  );
}
