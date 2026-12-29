import { cn } from "cn";

const bar = "block rounded-[3px] bg-primary/25";
const fill = "block rounded-md bg-primary/25";
const cta = "block h-1.5 rounded-full bg-primary";

const Lines = ({ widths, className }: { widths: string[]; className?: string }) => (
  <span className={cn("grid content-center gap-1", className)}>
    {widths.map((width, index) => (
      <span key={index} className={cn(bar, "h-1")} style={{ width }} />
    ))}
  </span>
);

const Cols = ({ count, className }: { count: number; className?: string }) => (
  <span className="grid gap-1" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
    {Array.from({ length: count }, (_, index) => (
      <span key={index} className={cn(fill, className)} />
    ))}
  </span>
);

const Titled = ({ children }: { children: React.ReactNode }) => (
  <span className="grid gap-1.5">
    <span className={cn(bar, "mx-auto h-1 w-2/5")} />
    {children}
  </span>
);

const THUMBS: Record<string, () => React.ReactNode> = {
  hero: () => (
    <span className="grid grid-cols-[1.2fr_1fr] items-center gap-2">
      <span className="grid gap-1">
        <span className={cn(bar, "h-1.5 w-full")} />
        <span className={cn(bar, "h-1 w-3/5")} />
        <span className={cn(cta, "mt-0.5 w-2/5")} />
      </span>
      <span className={cn(fill, "h-10")} />
    </span>
  ),
  logos: () => <Titled><Cols count={5} className="h-2.5 rounded-full" /></Titled>,
  "course-shelves": () => <Titled><Cols count={3} className="h-10" /></Titled>,
  "discovery-band": () => <span className={cn(fill, "grid grid-cols-[1fr_2fr] gap-1.5 p-1.5")}><span className={cn(bar, "h-1.5 w-full")} /><Cols count={3} className="h-6" /></span>,
  gates: () => <Cols count={3} className="h-5" />,
  "course-posters": () => <Titled><Cols count={4} className="h-7" /></Titled>,
  "feature-bento": () => <Titled><span className="grid grid-cols-[2fr_1fr] gap-1"><span className={cn(bar, "h-8 w-full")} /><Cols count={1} className="h-8" /></span></Titled>,
  "course-spotlight": () => <span className="grid grid-cols-[1.2fr_1fr] items-center gap-2"><span className={cn(fill, "h-10")} /><span className="grid gap-1"><span className={cn(bar, "h-1.5 w-full")} /><span className={cn(cta, "w-3/5")} /></span></span>,
  "carved-path": () => <Titled><span className={cn(fill, "h-3 w-full rounded-full")} /><Cols count={4} className="h-3" /></Titled>,
  "depth-features": () => <span className="grid grid-cols-[1fr_1.2fr] items-center gap-2"><Lines widths={["100%", "70%", "85%"]} /><span className={cn(fill, "aspect-square rounded-full")} /></span>,
  "grade-picker": () => <Titled><Cols count={3} className="h-2.5 rounded-t-md" /><Cols count={3} className="h-6" /></Titled>,
  timetable: () => <Titled><span className={cn(fill, "grid grid-cols-6 gap-1 p-1")}>{[5, 3, 6, 4, 5, 3].map((h, i) => <span key={i} className="block w-full self-end rounded-[2px] bg-primary/60" style={{ height: h * 3 }} />)}</span></Titled>,
  classroom: () => <Titled><span className="grid grid-cols-[1.2fr_1fr_1fr] gap-1"><span className={cn(fill, "row-span-2 h-12")} /><span className={cn(bar, "h-5 w-full")} /><span className={cn(bar, "h-5 w-full")} /><span className={cn(bar, "col-span-2 h-5 w-full")} /></span></Titled>,
  "course-index": () => <Titled><span className={cn(fill, "h-7 w-full")} /><Cols count={3} className="h-6" /></Titled>,
  "matn-notes": () => <span className={cn(fill, "grid grid-cols-[1fr_2fr_1fr] items-center gap-1.5 p-1.5")}><span className="block h-8 rounded-sm bg-primary/50" /><Lines widths={["100%", "80%"]} /><Lines widths={["90%", "70%", "80%"]} /></span>,
  "constellation-steps": () => <Titled><Cols count={3} className="h-5 rounded-full" /></Titled>,
  "category-chips": () => <Titled><Cols count={4} className="h-2.5 rounded-full" /></Titled>,
  courses: () => <Titled><Cols count={3} className="h-8" /></Titled>,
  "blog-posts": () => <Titled><Cols count={3} className="h-7" /><Lines widths={["80%", "60%"]} /></Titled>,
  "blog-feed": () => <Titled><Cols count={2} className="h-8" /><Cols count={3} className="h-5" /></Titled>,
  "article-body": () => <Lines widths={["60%", "100%", "92%", "100%", "70%"]} />,
  features: () => <Titled><Cols count={3} className="h-6" /></Titled>,
  pricing: () => <Titled><Cols count={3} className="h-9" /></Titled>,
  instructors: () => <Titled><Cols count={4} className="aspect-square rounded-full" /></Titled>,
  "course-categories": () => <Titled><Cols count={3} className="h-2.5 rounded-t-md" /><Cols count={3} className="h-6 rounded-lg" /></Titled>,
  stats: () => <Cols count={4} className="h-5" />,
  testimonials: () => <Titled><Cols count={2} className="h-7" /></Titled>,
  gallery: () => (
    <span className="grid gap-1">
      <Cols count={3} className="h-4" />
      <Cols count={3} className="h-4" />
    </span>
  ),
  steps: () => (
    <span className="relative grid grid-cols-3 justify-items-center">
      <span className="absolute inset-x-[16%] top-1/2 h-px bg-primary/30" />
      {[0, 1, 2].map((step) => (
        <span key={step} className="relative size-4 rounded-full bg-primary/25 ring-2 ring-muted" />
      ))}
    </span>
  ),
  faq: () => (
    <Titled>
      <span className="grid gap-1">
        {[0, 1, 2].map((row) => (
          <span key={row} className={cn(bar, "h-2 w-full")} />
        ))}
      </span>
    </Titled>
  ),
  video: () => (
    <span className={cn(fill, "relative grid h-11 place-items-center")}>
      <span className="size-0 border-y-[5px] border-s-[8px] border-y-transparent border-s-primary" />
    </span>
  ),
  "rich-text": () => <Lines widths={["70%", "100%", "88%", "55%"]} />,
  contact: () => (
    <span className="grid grid-cols-2 items-center gap-2">
      <Lines widths={["80%", "100%", "60%"]} />
      <span className="grid gap-1">
        <span className={cn(bar, "h-2")} />
        <span className={cn(bar, "h-2")} />
        <span className={cn(cta, "w-1/2")} />
      </span>
    </span>
  ),
  banner: () => (
    <span className={cn(fill, "grid h-9 content-center justify-items-center gap-1")}>
      <span className="h-1 w-1/2 rounded-[3px] bg-primary/50" />
      <span className={cn(cta, "w-1/5")} />
    </span>
  ),
  cta: () => (
    <span className="grid justify-items-center gap-1.5">
      <span className={cn(bar, "h-1.5 w-3/5")} />
      <span className={cn(bar, "h-1 w-2/5")} />
      <span className={cn(cta, "w-1/4")} />
    </span>
  ),
  "auth-form": () => (
    <span className="mx-auto grid w-1/2 gap-1 rounded-md border border-primary/25 p-1.5">
      <span className={cn(bar, "h-1.5")} />
      <span className={cn(bar, "h-1.5")} />
      <span className={cn(cta)} />
    </span>
  ),
  "announcement-bar": () => (
    <span className="grid gap-1.5 self-start">
      <span className="h-2 rounded-[3px] bg-primary" />
      <Lines widths={["60%", "40%"]} className="opacity-40" />
    </span>
  ),
  "site-header": () => (
    <span className="flex items-center gap-1.5 self-start rounded-md border border-primary/25 p-1.5">
      <span className="size-2.5 rounded-[3px] bg-primary" />
      <span className="flex flex-1 justify-center gap-1">
        {[0, 1, 2].map((link) => (
          <span key={link} className={cn(bar, "h-1 w-4")} />
        ))}
      </span>
      <span className={cn(cta, "w-5")} />
    </span>
  ),
  "site-footer": () => (
    <span className="grid grid-cols-3 gap-2 self-end rounded-md border border-primary/25 p-1.5">
      {[0, 1, 2].map((column) => (
        <Lines key={column} widths={["70%", "100%", "50%"]} />
      ))}
    </span>
  ),
};

export function WidgetThumb({ widget, className }: { widget: string; className?: string }) {
  const draw = THUMBS[widget] ?? THUMBS["rich-text"];

  return (
    <span aria-hidden="true" className={cn("grid h-[4.25rem] content-center bg-muted p-2.5", className)}>
      {draw()}
    </span>
  );
}
