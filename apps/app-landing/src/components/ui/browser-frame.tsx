import type { ReactNode } from "react";
import { IconLock } from "@easy-edu/icons";

export function BrowserFrame({ url, label, children }: { url: string; label: string; children: ReactNode }) {
  return (
    <div className="win" role="img" aria-label={label}>
      <div className="win-bar" aria-hidden="true">
        <span className="win-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url" dir="ltr">
          <IconLock className="i" />
          {url}
        </span>
      </div>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
