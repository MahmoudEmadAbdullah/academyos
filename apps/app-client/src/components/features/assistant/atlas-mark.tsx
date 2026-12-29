import { useId } from "react";
import { cn } from "cn";

export function AtlasMark({ className, live = false }: { className?: string; live?: boolean }) {
  const gradient = useId();

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={cn("atlas-mark", live && "atlas-mark--live", className)}>
      <defs>
        <radialGradient id={gradient} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="var(--blue-400)" />
          <stop offset="1" stopColor="var(--blue-800)" />
        </radialGradient>
      </defs>

      <circle cx="24" cy="24" r="13" fill={`url(#${gradient})`} />
      <path
        d="M11.5 21q12.5 5 25 0M12.5 29q11.5 4 23 0M24 11q-7 13 0 26M24 11q7 13 0 26"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="1.3"
      />

      <g transform="rotate(-24 24 24)">
        <ellipse cx="24" cy="24" rx="22" ry="7.5" stroke="var(--blue-500)" strokeOpacity="0.55" strokeWidth="1.6" />
        <g className="atlas-mark__x">
          <circle className="atlas-mark__y" cx="24" cy="24" r="3.2" fill="var(--coral-500)" />
        </g>
      </g>
    </svg>
  );
}
