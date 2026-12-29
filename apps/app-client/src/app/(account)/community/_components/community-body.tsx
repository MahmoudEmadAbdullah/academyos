import { Fragment, type ReactNode } from "react";
import { cn } from "cn";

type Block = { kind: "p"; text: string } | { kind: "ul"; items: string[] } | { kind: "code"; text: string };

const URL = /(https?:\/\/[^\s<>()]+[^\s<>().,،؛!?'"»])/g;

function blocks(source: string): Block[] {
  const out: Block[] = [];
  const parts = source.replace(/\r\n?/g, "\n").split(/```/);
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      const text = part.replace(/^[a-z]*\n/i, "").replace(/\n$/, "");
      if (text.trim()) out.push({ kind: "code", text });
      return;
    }
    for (const chunk of part.split(/\n{2,}/)) {
      const lines = chunk.split("\n").filter((line) => line.trim());
      if (!lines.length) continue;
      if (lines.every((line) => /^\s*[-•]\s+/.test(line))) out.push({ kind: "ul", items: lines.map((line) => line.replace(/^\s*[-•]\s+/, "")) });
      else out.push({ kind: "p", text: lines.join("\n") });
    }
  });
  return out;
}

function linkify(text: string): ReactNode[] {
  return text.split(URL).map((piece, index) =>
    index % 2 === 1 ? (
      <a
        key={index}
        href={piece}
        target="_blank"
        rel="nofollow ugc noopener noreferrer"
        dir="ltr"
        className="break-all text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
      >
        {piece}
      </a>
    ) : (
      <Fragment key={index}>{piece}</Fragment>
    ),
  );
}

export function CommunityBody({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-3 text-[0.9375rem] leading-[1.9] text-foreground/90", className)} dir="auto">
      {blocks(text).map((block, index) =>
        block.kind === "code" ? (
          <pre key={index} dir="auto" className="overflow-x-auto rounded-xl border bg-muted/60 px-4 py-3 font-mono text-[0.8125rem] leading-relaxed text-foreground">
            {block.text}
          </pre>
        ) : block.kind === "ul" ? (
          <ul key={index} className="space-y-1.5 ps-5">
            {block.items.map((item, line) => (
              <li key={line} className="list-disc marker:text-primary/60">
                {linkify(item)}
              </li>
            ))}
          </ul>
        ) : (
          <p key={index} className="whitespace-pre-line break-words">
            {linkify(block.text)}
          </p>
        ),
      )}
    </div>
  );
}
