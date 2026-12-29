'use client';

import { useState, type ReactNode } from 'react';

export interface DepthItem {
  id: string;
  title: string;
  text?: string;
  pit: ReactNode;
}

export function DepthSwitch({ items, head }: { items: DepthItem[]; head: ReactNode }) {
  const [active, setActive] = useState(0);

  return (
    <div className="nqd-depth">
      <div>
        {head}
        <div className="nqd-depth__list">
          {items.map((item, index) => (
            <button key={item.id} type="button" data-academyos-block={item.id} className="nqd-depth__item" aria-pressed={index === active} onClick={() => setActive(index)}>
              <h3>{item.title}</h3>
              {item.text ? <p>{item.text}</p> : null}
            </button>
          ))}
        </div>
      </div>
      <div className="nqd-depth__pit">
        {items.map((item, index) => (
          <div key={item.id} hidden={index !== active}>
            {item.pit}
          </div>
        ))}
      </div>
    </div>
  );
}
