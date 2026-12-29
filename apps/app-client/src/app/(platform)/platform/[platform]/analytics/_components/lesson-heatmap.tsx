"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type TablerIcon, IconEye, IconFlagCheck, IconHourglassHigh, IconPlayerSkipForward, IconRepeat, IconTrendingDown, IconWaveSine } from "@easy-edu/icons";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type LessonHeatmap, useLessonHeatmap } from "../_hooks/use-lesson-heatmap";

const clock = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds));
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`;
};

const notable = (students: number | undefined, viewers: number) =>
  Boolean(students && students >= 2 && students / viewers >= 0.1);

export function LessonHeatmapDialog({ lesson, onClose }: { lesson: { _id: string; title: string } | null; onClose: () => void }) {
  const t = useTranslations("analytics.heat");
  const { data, isPending, isError } = useLessonHeatmap(lesson?._id ?? null);

  return (
    <Dialog open={lesson !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate">{lesson?.title}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>

        {isError ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("loadError")}</p>
        ) : isPending || !data ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-20 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : data.viewers === 0 ? (
          <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <Heat data={data} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Heat({ data }: { data: LessonHeatmap }) {
  const t = useTranslations("analytics.heat");
  const format = useFormatter();
  const percent = (value: number) => format.number(value / 100, { style: "percent" });

  const rows = data.buckets.map((bucket) => ({
    atSec: bucket.atSec,
    reach: Math.round((bucket.viewers / data.viewers) * 100),
    viewers: bucket.viewers,
    stopped: bucket.stopped,
    replays: bucket.replays,
  }));
  const peakStopped = Math.max(1, ...rows.map((row) => row.stopped));
  const peakReplays = Math.max(1, ...rows.map((row) => row.replays));
  const hasReplays = rows.some((row) => row.replays > 0);
  const replayed = notable(data.mostReplayed?.students, data.tracked || 1) ? data.mostReplayed : null;

  const skipped = notable(data.skipped?.students, data.viewers) ? data.skipped : null;
  const step = data.durationSec / Math.max(1, data.buckets.length);
  const sameSpot = Boolean(skipped && data.biggestDrop && Math.abs(data.biggestDrop.atSec - skipped.atSec) <= step * 1.5);
  const drop = !sameSpot && notable(data.biggestDrop?.students, data.viewers) ? data.biggestDrop : null;

  const tiles: { key: string; icon: TablerIcon; value: string }[] = [
    { key: "viewers", icon: IconEye, value: format.number(data.viewers) },
    { key: "average", icon: IconHourglassHigh, value: percent(data.averagePercent) },
    { key: "end", icon: IconFlagCheck, value: percent(data.endPercent) },
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-3">
        {tiles.map(({ key, icon: Icon, value }) => (
          <div key={key} className="rounded-xl border bg-card p-3">
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
              <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
              <span className="truncate">{t(`tile.${key}`)}</span>
            </dt>
            <dd className="mt-2 text-xl font-semibold tabular-nums leading-[1.5]">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-xl border bg-card p-3 pt-4">
        <div dir="ltr" className="h-64" role="img" aria-label={t("chartLabel")}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
              <defs>
                <linearGradient id="heat-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
              <XAxis
                dataKey="atSec"
                type="number"
                domain={[0, data.durationSec]}
                tickFormatter={clock}
                tickCount={7}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis
                yAxisId="reach"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value: number) => `${value}%`}
                width={40}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis yAxisId="stopped" hide domain={[0, peakStopped * 3]} />
              <YAxis yAxisId="replays" hide domain={[0, peakReplays * 1.6]} />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const row = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined;
                  if (!row) return null;
                  return (
                    <div dir="auto" className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md">
                      <p className="text-[11px] leading-tight text-muted-foreground tabular-nums">{clock(row.atSec)}</p>
                      <p className="text-sm font-semibold leading-tight">{t("tipReach", { percent: percent(row.reach), count: row.viewers })}</p>
                      {row.stopped > 0 && <p className="text-[11px] leading-tight text-warning">{t("tipStopped", { count: row.stopped })}</p>}
                      {row.replays > 0 && <p className="text-[11px] leading-tight text-violet-600 dark:text-violet-400">{t("tipReplays", { count: row.replays })}</p>}
                    </div>
                  );
                }}
              />
              <Bar yAxisId="stopped" dataKey="stopped" fill="var(--warning)" fillOpacity={0.75} maxBarSize={10} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Area
                yAxisId="reach"
                type="monotone"
                dataKey="reach"
                stroke="var(--primary)"
                strokeWidth={2.25}
                fill="url(#heat-fill)"
                isAnimationActive={false}
                activeDot={{ r: 4 }}
              />
              {hasReplays && (
                <Line
                  yAxisId="replays"
                  type="monotone"
                  dataKey="replays"
                  stroke="var(--color-violet-500, #8b5cf6)"
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {data.checkpoints.map((checkpoint) => (
                <ReferenceLine key={checkpoint.atSec} yAxisId="reach" x={checkpoint.atSec} stroke="var(--muted-foreground)" strokeDasharray="2 4" />
              ))}
              {drop && <ReferenceLine yAxisId="reach" x={drop.atSec} stroke="var(--destructive)" strokeWidth={1.5} strokeDasharray="5 4" />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-primary" aria-hidden="true" />
            {t("legendReach")}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-warning" aria-hidden="true" />
            {t("legendStopped")}
          </li>
          {hasReplays && (
            <li className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-violet-500" aria-hidden="true" />
              {t("legendReplays")}
            </li>
          )}
          {data.checkpoints.length > 0 && (
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-0 border-s border-dashed border-muted-foreground" aria-hidden="true" />
              {t("legendCheckpoint")}
            </li>
          )}
          {drop && (
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-0 border-s-2 border-dashed border-destructive" aria-hidden="true" />
              {t("legendDrop")}
            </li>
          )}
        </ul>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {drop && (
          <Insight icon={IconTrendingDown} title={t("dropTitle", { at: clock(drop.atSec) })}>
            {t("dropBody", { count: drop.students })}
          </Insight>
        )}
        {skipped && (
          <Insight icon={IconPlayerSkipForward} title={t("skippedTitle", { at: clock(skipped.atSec) })}>
            {t("skippedBody", { count: skipped.students })}
          </Insight>
        )}
        {replayed && (
          <Insight icon={IconRepeat} title={t("replayedTitle", { at: clock(replayed.atSec) })}>
            {t("replayedBody", { times: replayed.times, students: replayed.students })}
          </Insight>
        )}
        {!drop && !skipped && !replayed && (
          <Insight icon={IconWaveSine} title={t("steadyTitle")}>
            {t("steadyBody")}
          </Insight>
        )}
      </ul>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {t("note")}
        {data.tracked < data.viewers ? ` ${t("tracked", { tracked: data.tracked, viewers: data.viewers })}` : ""}
        {data.sampled ? ` ${t("sampled")}` : ""}
      </p>
    </div>
  );
}

function Insight({ icon: Icon, title, children }: { icon: TablerIcon; title: string; children: string }) {
  return (
    <li className="flex gap-3 rounded-xl border bg-card p-3">
      <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}
