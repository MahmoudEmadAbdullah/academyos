import {
  applyHomography,
  computeHomography,
  Homography,
  Point,
} from './homography.util';
import {
  BUBBLE_RADIUS,
  CODE_CELL,
  CODE_CELLS,
  LayoutBubbleRow,
  MARKER_CENTERS,
  Rect,
} from './paper-layout.util';
import { decodeSheetCode } from './sheet-code.util';
import { PaperMarkStatus } from '@academyos/enums';

export interface GrayImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export function sample(img: GrayImage, point: Point): number {
  const x = Math.min(Math.max(point.x - 0.5, 0), img.width - 1);
  const y = Math.min(Math.max(point.y - 0.5, 0), img.height - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, img.width - 1);
  const y1 = Math.min(y0 + 1, img.height - 1);
  const fx = x - x0;
  const fy = y - y0;
  const at = (px: number, py: number) => img.data[py * img.width + px];
  const top = at(x0, y0) * (1 - fx) + at(x1, y0) * fx;
  const bottom = at(x0, y1) * (1 - fx) + at(x1, y1) * fx;
  return top * (1 - fy) + bottom * fy;
}

export function otsuThreshold(data: Uint8Array): number {
  const histogram = new Array<number>(256).fill(0);
  for (let i = 0; i < data.length; i++) histogram[data[i]] += 1;

  const total = data.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];

  let background = 0;
  let sumBackground = 0;
  let best = 0;
  let threshold = 127;
  for (let t = 0; t < 256; t++) {
    background += histogram[t];
    if (!background) continue;
    const foreground = total - background;
    if (!foreground) break;
    sumBackground += t * histogram[t];
    const meanBackground = sumBackground / background;
    const meanForeground = (sum - sumBackground) / foreground;
    const between =
      background * foreground * (meanBackground - meanForeground) ** 2;
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

interface Blob {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  count: number;
  sumX: number;
  sumY: number;
  edge: boolean;
}

export function findCornerMarkers(img: GrayImage): Point[] | null {
  const { width, height, data } = img;
  const threshold = Math.min(otsuThreshold(data), 160);
  const minDim = Math.min(width, height);
  const minSide = minDim * 0.012;
  const maxSide = minDim * 0.09;

  const seen = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const blobs: Blob[] = [];

  for (let start = 0; start < data.length; start++) {
    if (seen[start] || data[start] > threshold) continue;

    const blob: Blob = {
      minX: width,
      maxX: 0,
      minY: height,
      maxY: 0,
      count: 0,
      sumX: 0,
      sumY: 0,
      edge: false,
    };
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;

    while (top) {
      const index = stack[--top];
      const x = index % width;
      const y = (index - x) / width;
      blob.count += 1;
      blob.sumX += x;
      blob.sumY += y;
      if (x < blob.minX) blob.minX = x;
      if (x > blob.maxX) blob.maxX = x;
      if (y < blob.minY) blob.minY = y;
      if (y > blob.maxY) blob.maxY = y;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1)
        blob.edge = true;

      const neighbours = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        y > 0 ? index - width : -1,
        y < height - 1 ? index + width : -1,
      ];
      for (const next of neighbours) {
        if (next < 0 || seen[next] || data[next] > threshold) continue;
        seen[next] = 1;
        stack[top++] = next;
      }
    }

    const w = blob.maxX - blob.minX + 1;
    const h = blob.maxY - blob.minY + 1;
    if (blob.edge || w < minSide || h < minSide || w > maxSide || h > maxSide)
      continue;
    if (w / h < 0.6 || w / h > 1.67 || blob.count / (w * h) < 0.7) continue;
    blobs.push(blob);
  }

  const corners: Point[] = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  const inQuadrant = (point: Point, corner: number) =>
    (corner === 0 || corner === 3
      ? point.x < width / 2
      : point.x >= width / 2) &&
    (corner < 2 ? point.y < height / 2 : point.y >= height / 2);

  const found: Point[] = [];
  for (let corner = 0; corner < 4; corner++) {
    let best: Point | null = null;
    let bestDistance = Infinity;
    for (const blob of blobs) {
      const center = {
        x: blob.sumX / blob.count + 0.5,
        y: blob.sumY / blob.count + 0.5,
      };
      if (!inQuadrant(center, corner)) continue;
      const distance = Math.hypot(
        center.x - corners[corner].x,
        center.y - corners[corner].y,
      );
      if (distance < bestDistance) {
        bestDistance = distance;
        best = center;
      }
    }
    if (!best) return null;
    found.push(best);
  }

  return plausibleQuad(found, minDim) ? found : null;
}

function plausibleQuad(points: Point[], minDim: number): boolean {
  let sign = 0;
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const a = points[i];
    const b = points[(i + 1) % 4];
    const c = points[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (!cross) return false;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
    area += a.x * b.y - b.x * a.y;
  }
  if (Math.abs(area) / 2 < minDim * minDim * 0.15) return false;

  const side = (i: number) =>
    Math.hypot(
      points[(i + 1) % 4].x - points[i].x,
      points[(i + 1) % 4].y - points[i].y,
    );
  const ratio = (a: number, b: number) => Math.max(a, b) / Math.min(a, b);
  return ratio(side(0), side(2)) < 1.8 && ratio(side(1), side(3)) < 1.8;
}

function gridIn(rect: Rect, steps: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      points.push({
        x: rect.x + ((i + 0.5) / steps) * rect.w,
        y: rect.y + ((j + 0.5) / steps) * rect.h,
      });
    }
  }
  return points;
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 255
  );
}

export function readCodeBits(img: GrayImage, h: Homography): boolean[] | null {
  const white = percentile(
    Array.from({ length: 40 }, (_, i) =>
      sample(
        img,
        applyHomography(h, {
          x: CODE_CELLS[0].x + i * 3,
          y: CODE_CELLS[0].y - 2.5,
        }),
      ),
    ),
    0.8,
  );
  if (white < 40) return null;

  const inset = CODE_CELL * 0.2;
  const darkness = CODE_CELLS.map((cell) => {
    const inner = {
      x: cell.x + inset,
      y: cell.y + inset,
      w: cell.w - 2 * inset,
      h: cell.h - 2 * inset,
    };
    const values = gridIn(inner, 4).map((point) =>
      sample(img, applyHomography(h, point)),
    );
    return (
      1 - values.reduce((sum, value) => sum + value, 0) / values.length / white
    );
  });

  const split = bestSplit(darkness);
  if (split === null) return null;
  return darkness.map((value) => value > split);
}

function bestSplit(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  let best = -1;
  let split: number | null = null;
  for (let i = 1; i < sorted.length; i++) {
    const low = sorted.slice(0, i);
    const high = sorted.slice(i);
    const meanLow = low.reduce((s, v) => s + v, 0) / low.length;
    const meanHigh = high.reduce((s, v) => s + v, 0) / high.length;
    const score = low.length * high.length * (meanHigh - meanLow) ** 2;
    if (score > best && meanHigh - meanLow > 0.25) {
      best = score;
      split = (sorted[i - 1] + sorted[i]) / 2;
    }
  }
  return split;
}

export interface SheetMatch {
  code: number;
  homography: Homography;
}

export function matchSheet(img: GrayImage): SheetMatch | 'markers' | 'code' {
  const markers = findCornerMarkers(img);
  if (!markers) return 'markers';

  for (const rotation of [0, 2, 1, 3]) {
    const target = MARKER_CENTERS.map((_, i) => markers[(i + rotation) % 4]);
    const homography = computeHomography(MARKER_CENTERS, target);
    if (!homography) continue;
    const bits = readCodeBits(img, homography);
    const code = bits ? decodeSheetCode(bits) : null;
    if (code) return { code, homography };
  }
  return 'code';
}

export function bubbleFill(
  img: GrayImage,
  h: Homography,
  cx: number,
  cy: number,
): number {
  const ring: number[] = [];
  for (const dy of [-BUBBLE_RADIUS - 1.1, BUBBLE_RADIUS + 1.1]) {
    for (const dx of [-2, -1, 0, 1, 2])
      ring.push(sample(img, applyHomography(h, { x: cx + dx, y: cy + dy })));
  }
  const white = percentile(ring, 0.8);
  if (white < 40) return 0;

  const inner = BUBBLE_RADIUS * 0.6;
  let dark = 0;
  let total = 0;
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      const dx = (i / 3) * inner;
      const dy = (j / 3) * inner;
      if (dx * dx + dy * dy > inner * inner) continue;
      total += 1;
      if (
        sample(img, applyHomography(h, { x: cx + dx, y: cy + dy })) <
        white * 0.6
      )
        dark += 1;
    }
  }
  return total ? dark / total : 0;
}

export const BUBBLE_FILLED = 0.45;
export const BUBBLE_EMPTY = 0.2;

export interface ChoiceDecision {
  status: PaperMarkStatus;
  picked: number | null;
}

export function decideChoices(fills: number[]): ChoiceDecision {
  const filled = fills
    .map((fill, i) => ({ fill, i }))
    .filter(({ fill }) => fill >= BUBBLE_FILLED);
  const doubtful = fills.some(
    (fill) => fill >= BUBBLE_EMPTY && fill < BUBBLE_FILLED,
  );

  if (filled.length > 1)
    return { status: PaperMarkStatus.MULTIPLE, picked: null };
  if (filled.length === 1 && !doubtful)
    return { status: PaperMarkStatus.OK, picked: filled[0].i };
  if (!filled.length && !doubtful)
    return { status: PaperMarkStatus.BLANK, picked: null };
  return { status: PaperMarkStatus.UNCLEAR, picked: null };
}

export interface ReadRow {
  question: string;
  status: PaperMarkStatus;
  value: string | null;
  fills: number[];
}

export function readBubbleRows(
  img: GrayImage,
  h: Homography,
  rows: LayoutBubbleRow[],
): ReadRow[] {
  return rows.map((row) => {
    const fills = row.choices.map((choice) =>
      bubbleFill(img, h, choice.cx, choice.cy),
    );
    const decision = decideChoices(fills);
    return {
      question: row.question,
      status: decision.status,
      value:
        decision.picked === null ? null : row.choices[decision.picked].value,
      fills: fills.map((fill) => Math.round(fill * 100) / 100),
    };
  });
}

export function warpRect(
  img: GrayImage,
  h: Homography,
  rect: Rect,
  pxPerMm: number,
): GrayImage {
  const width = Math.max(1, Math.round(rect.w * pxPerMm));
  const height = Math.max(1, Math.round(rect.h * pxPerMm));
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const point = applyHomography(h, {
        x: rect.x + (x + 0.5) / pxPerMm,
        y: rect.y + (y + 0.5) / pxPerMm,
      });
      data[y * width + x] = Math.round(sample(img, point));
    }
  }
  return { width, height, data };
}
