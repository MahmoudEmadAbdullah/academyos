'use client';

import { useState, type ReactNode } from 'react';

interface Item {
  id: string;
  certificate: boolean;
  rating: number;
  node: ReactNode;
}

type Filter = 'all' | 'certificate' | 'top';

export function PosterFilter({ items, labels, big }: { items: Item[]; labels: Record<Filter, string>; big: boolean }) {
  const [filter, setFilter] = useState<Filter>('all');
  const certified = items.some((item) => item.certificate);
  const rated = items.some((item) => item.rating > 0);

  const shown =
    filter === 'certificate' ? items.filter((item) => item.certificate) : filter === 'top' ? [...items].filter((item) => item.rating > 0).sort((a, b) => b.rating - a.rating) : items;

  const options = (['all', ...(certified ? ['certificate'] : []), ...(rated ? ['top'] : [])] as Filter[]);

  return (
    <>
      {options.length > 1 ? (
        <div className="sdm-filter" role="group">
          {options.map((option) => (
            <button key={option} type="button" className="sdm-chip" aria-pressed={filter === option} onClick={() => setFilter(option)}>
              {labels[option]}
            </button>
          ))}
        </div>
      ) : null}
      <div className={big ? 'sdm-pgrid sdm-pgrid--big' : 'sdm-pgrid'}>
        {shown.map((item) => (
          <div key={item.id}>{item.node}</div>
        ))}
      </div>
    </>
  );
}
