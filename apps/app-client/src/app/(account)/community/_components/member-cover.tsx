import { cn } from "cn";

const PALETTES = [
  ["var(--blue-700)", "#6D5BFF", "#22D3EE"],
  ["#4338CA", "var(--blue-600)", "#38BDF8"],
  ["var(--blue-800)", "#0EA5E9", "#A78BFA"],
  ["#5B21B6", "#6D5BFF", "var(--blue-500)"],
] as const;

function hash(value: string) {
  let h = 0;
  for (let index = 0; index < value.length; index++) h = (h * 31 + value.charCodeAt(index)) >>> 0;
  return h;
}

export function MemberCover({ seed, className }: { seed: string; className?: string }) {
  const h = hash(seed);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const angle = 110 + (h % 70);
  const spot = 15 + (h % 70);

  return (
    <div
      aria-hidden="true"
      className={cn("relative overflow-hidden", className)}
      style={{ backgroundImage: `radial-gradient(60% 120% at ${spot}% 0%, ${c}66, transparent 60%), linear-gradient(${angle}deg, ${a}, ${b})` }}
    >
      <div
        className="absolute inset-0 opacity-25 mix-blend-overlay"
        style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 70%) 1px, transparent 1px)", backgroundSize: "18px 18px" }}
      />
      <div className="absolute -end-16 -bottom-24 size-72 rounded-full border border-white/15" />
      <div className="absolute -end-4 -bottom-12 size-44 rounded-full border border-white/10" />
    </div>
  );
}
