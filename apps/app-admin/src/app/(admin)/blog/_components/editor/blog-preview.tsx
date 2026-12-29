"use client";

import { Fragment } from "react";

import type { BlogBlock } from "../../_hooks/use-blog";

const TOKEN = /\[([^\]\n]{1,300})\]\(([^)\s]{1,600})\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(<Fragment key={key++}>{text.slice(last, index)}</Fragment>);
    if (match[1] !== undefined) {
      parts.push(
        <a key={key++} href={/^(https?:\/\/|\/(?!\/))/.test(match[2]) ? match[2] : undefined} className="text-primary underline" target="_blank" rel="noreferrer">
          {match[1]}
        </a>,
      );
    } else if (match[3] !== undefined) parts.push(<strong key={key++}>{match[3]}</strong>);
    else if (match[4] !== undefined) parts.push(<em key={key++}>{match[4]}</em>);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}

const TONE: Record<string, string> = { info: "border-primary", tip: "border-success", warning: "border-warning" };

export function BlogPreview({ title, excerpt, coverUrl, body, courseNames }: { title: string; excerpt: string; coverUrl: string | null; body: BlogBlock[]; courseNames: Map<string, string> }) {
  return (
    <article className="mx-auto max-w-2xl space-y-5 text-base leading-8">
      <h1 className="text-3xl font-bold leading-tight">{title}</h1>
      {excerpt && <p className="text-lg text-muted-foreground">{excerpt}</p>}
      {coverUrl && <img src={coverUrl} alt="" className="w-full rounded-xl" />}
      {body.map((block) => {
        switch (block.type) {
          case "paragraph":
            return (
              <p key={block.id} className="whitespace-pre-line">
                <Inline text={block.text ?? ""} />
              </p>
            );
          case "heading":
            return block.level === 3 ? (
              <h3 key={block.id} className="pt-2 text-xl font-semibold">
                {block.text}
              </h3>
            ) : (
              <h2 key={block.id} className="pt-3 text-2xl font-semibold">
                {block.text}
              </h2>
            );
          case "list": {
            const items = (block.items ?? []).filter((item) => item.trim());
            const Tag = block.ordered ? "ol" : "ul";
            return (
              <Tag key={block.id} className={block.ordered ? "list-decimal space-y-1 ps-6" : "list-disc space-y-1 ps-6"}>
                {items.map((item, index) => (
                  <li key={index}>
                    <Inline text={item} />
                  </li>
                ))}
              </Tag>
            );
          }
          case "quote":
            return (
              <blockquote key={block.id} className="border-s-4 border-primary ps-4 text-lg">
                <Inline text={block.text ?? ""} />
                {block.cite && <cite className="mt-1 block text-sm not-italic text-muted-foreground">{block.cite}</cite>}
              </blockquote>
            );
          case "callout":
            return (
              <aside key={block.id} className={`rounded-lg border-s-4 bg-muted/50 p-4 ${TONE[block.tone ?? "info"] ?? TONE.info}`}>
                <Inline text={block.text ?? ""} />
              </aside>
            );
          case "image":
            return block.url ? (
              <figure key={block.id}>
                <img src={block.url} alt={block.alt ?? ""} className="w-full rounded-xl" />
                {block.caption && <figcaption className="mt-1 text-center text-sm text-muted-foreground">{block.caption}</figcaption>}
              </figure>
            ) : null;
          case "video":
            return (
              <div key={block.id} className="grid aspect-video place-items-center rounded-xl bg-muted text-sm text-muted-foreground" dir="ltr">
                {block.provider} · {block.videoId}
              </div>
            );
          case "code":
            return (
              <pre key={block.id} dir="ltr" className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm text-slate-100">
                <code>{block.text}</code>
              </pre>
            );
          case "course":
            return block.course ? (
              <div key={block.id} className="rounded-xl border bg-muted/40 p-4 font-medium">
                {courseNames.get(block.course) ?? "—"}
              </div>
            ) : null;
          case "cta":
            return (
              <div key={block.id} className="space-y-2 rounded-xl bg-primary p-5 text-primary-foreground">
                <p className="text-lg font-semibold">{block.title}</p>
                {block.text && <p className="opacity-90">{block.text}</p>}
                {block.label && <span className="inline-block rounded-md bg-background px-3 py-1.5 text-sm text-primary">{block.label}</span>}
              </div>
            );
          case "faq":
            return (
              <div key={block.id} className="space-y-2">
                {(block.faq ?? []).map((item, index) => (
                  <details key={index} className="rounded-lg border p-3">
                    <summary className="cursor-pointer font-medium">{item.q}</summary>
                    <p className="mt-2 text-muted-foreground">
                      <Inline text={item.a} />
                    </p>
                  </details>
                ))}
              </div>
            );
          case "divider":
            return <hr key={block.id} />;
          default:
            return null;
        }
      })}
    </article>
  );
}
