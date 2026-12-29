'use client';

import { useState, type ReactNode } from 'react';

export function BandTabs({ tabs }: { tabs: { id: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  return (
    <div className="rwq-band__main">
      {tabs.length > 1 ? (
        <div className="rwq-band__tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === current.id}
              className="rwq-pill"
              data-academyos-block={tab.id}
              onClick={() => setActive(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="rwq-band__cards" role="tabpanel">
        {current.panel}
      </div>
    </div>
  );
}
