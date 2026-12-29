import type { ThemeLayout } from '@/types/theme';

const layouts = {
  'academy@v1': () => import('./academy/v3'),
  'academy@v2': () => import('./academy/v3'),
  'academy@v3': () => import('./academy/v3'),
  'adwaa@v1': () => import('./adwaa/v1'),
  'athar@v1': () => import('./athar/v1'),
  'hessa@v1': () => import('./hessa/v1'),
  'matn@v1': () => import('./matn/v1'),
  'naqsh@v1': () => import('./naqsh/v1'),
  'riwaq@v1': () => import('./riwaq/v1'),
  'sadeem@v1': () => import('./sadeem/v1'),
} as const;

export type LayoutId = keyof typeof layouts;

export const DEFAULT_LAYOUT: LayoutId = 'academy@v3';

export const layoutIds = Object.keys(layouts) as LayoutId[];

export const hasLayout = (key: string, version: string): boolean =>
  `${key}@${version}` in layouts;

export async function loadLayout(key: string, version: string): Promise<ThemeLayout> {
  const id = `${key}@${version}` as LayoutId;
  const load = layouts[id] ?? layouts[DEFAULT_LAYOUT];

  if (!layouts[id] && process.env.NODE_ENV !== 'production') {
    console.warn(`[theme] "${id}" غير موجود — تم استخدام ${DEFAULT_LAYOUT}`);
  }

  const mod = await load();
  return mod.default;
}
