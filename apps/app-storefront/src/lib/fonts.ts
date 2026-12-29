import localFont from 'next/font/local';

const plexArabic = localFont({
  src: [
    { path: '../fonts/ibm-plex-sans-arabic-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-arabic-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-arabic-600.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-arabic-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
});
const plexArabicLatin = localFont({
  src: [
    { path: '../fonts/ibm-plex-sans-arabic-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-latin-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-latin-600.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-arabic-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-plex-arabic-latin',
  display: 'swap',
});

const elMessiri = localFont({
  src: [
    { path: '../fonts/el-messiri-arabic.woff2', weight: '500 700', style: 'normal' },
  ],
  variable: '--font-el-messiri',
  display: 'swap',
});
const elMessiriLatin = localFont({
  src: [
    { path: '../fonts/el-messiri-latin.woff2', weight: '500 700', style: 'normal' },
  ],
  variable: '--font-el-messiri-latin',
  display: 'swap',
});

const baloo = localFont({
  src: [
    { path: '../fonts/baloo-bhaijaan-2-arabic.woff2', weight: '500 800', style: 'normal' },
  ],
  variable: '--font-baloo',
  display: 'swap',
});
const balooLatin = localFont({
  src: [
    { path: '../fonts/baloo-bhaijaan-2-latin.woff2', weight: '500 800', style: 'normal' },
  ],
  variable: '--font-baloo-latin',
  display: 'swap',
});

const notoNaskh = localFont({
  src: [{ path: '../fonts/noto-naskh-arabic-arabic.woff2', weight: '400 700', style: 'normal' }],
  variable: '--font-noto-naskh',
  display: 'swap',
});
const notoNaskhLatin = localFont({
  src: [{ path: '../fonts/noto-naskh-arabic-latin.woff2', weight: '400 700', style: 'normal' }],
  variable: '--font-noto-naskh-latin',
  display: 'swap',
});

const cairo = localFont({
  src: [
    { path: '../fonts/cairo-arabic.woff2', weight: '400 700', style: 'normal' },
  ],
  variable: '--font-cairo',
  display: 'swap',
});
const cairoLatin = localFont({
  src: [
    { path: '../fonts/cairo-latin.woff2', weight: '400 700', style: 'normal' },
  ],
  variable: '--font-cairo-latin',
  display: 'swap',
});

const tajawal = localFont({
  src: [
    { path: '../fonts/tajawal-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/tajawal-arabic-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/tajawal-arabic-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-tajawal',
  display: 'swap',
});
const tajawalLatin = localFont({
  src: [
    { path: '../fonts/tajawal-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/tajawal-latin-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/tajawal-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-tajawal-latin',
  display: 'swap',
});

const almarai = localFont({
  src: [
    { path: '../fonts/almarai-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/almarai-arabic-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-almarai',
  display: 'swap',
});

const notoKufi = localFont({
  src: [{ path: '../fonts/noto-kufi-arabic-arabic.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-noto-kufi',
  display: 'swap',
});

const readexPro = localFont({
  src: [
    { path: '../fonts/readex-pro-arabic.woff2', weight: '400 600', style: 'normal' },
  ],
  variable: '--font-readex',
  display: 'swap',
});
const readexProLatin = localFont({
  src: [
    { path: '../fonts/readex-pro-latin.woff2', weight: '400 600', style: 'normal' },
  ],
  variable: '--font-readex-latin',
  display: 'swap',
});

const alexandria = localFont({
  src: [
    { path: '../fonts/alexandria-arabic.woff2', weight: '300 800', style: 'normal' },
  ],
  variable: '--font-alexandria',
  display: 'swap',
});
const alexandriaLatin = localFont({
  src: [
    { path: '../fonts/alexandria-latin.woff2', weight: '300 800', style: 'normal' },
  ],
  variable: '--font-alexandria-latin',
  display: 'swap',
});

const amiri = localFont({
  src: [
    { path: '../fonts/amiri-arabic-400-italic.woff2', weight: '400', style: 'italic' },
    { path: '../fonts/amiri-arabic-700-italic.woff2', weight: '700', style: 'italic' },
    { path: '../fonts/amiri-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/amiri-arabic-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-amiri',
  display: 'swap',
});
const amiriLatin = localFont({
  src: [
    { path: '../fonts/amiri-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: '../fonts/amiri-latin-700-italic.woff2', weight: '700', style: 'italic' },
    { path: '../fonts/amiri-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/amiri-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-amiri-latin',
  display: 'swap',
});

export const FONT_STACKS: Record<string, string> = {
  'plex-arabic': 'var(--font-plex-arabic), var(--font-plex-arabic-latin), system-ui, sans-serif',
  cairo: 'var(--font-cairo), var(--font-cairo-latin), system-ui, sans-serif',
  tajawal: 'var(--font-tajawal), var(--font-tajawal-latin), system-ui, sans-serif',
  almarai: 'var(--font-almarai), system-ui, sans-serif',
  'noto-kufi': 'var(--font-noto-kufi), system-ui, sans-serif',
  readex: 'var(--font-readex), var(--font-readex-latin), system-ui, sans-serif',
  alexandria: 'var(--font-alexandria), var(--font-alexandria-latin), system-ui, sans-serif',
  'el-messiri': 'var(--font-el-messiri), var(--font-el-messiri-latin), system-ui, sans-serif',
  baloo: 'var(--font-baloo), var(--font-baloo-latin), system-ui, sans-serif',
  'noto-naskh': 'var(--font-noto-naskh), var(--font-noto-naskh-latin), serif',
};

export const DEFAULT_FONT_KEY = 'plex-arabic';

export const fontVariables = [
  plexArabic.variable,
  plexArabicLatin.variable,
  elMessiri.variable,
  elMessiriLatin.variable,
  baloo.variable,
  balooLatin.variable,
  notoNaskh.variable,
  notoNaskhLatin.variable,
  cairo.variable,
  cairoLatin.variable,
  tajawal.variable,
  tajawalLatin.variable,
  almarai.variable,
  notoKufi.variable,
  readexPro.variable,
  readexProLatin.variable,
  alexandria.variable,
  alexandriaLatin.variable,
  amiri.variable,
  amiriLatin.variable,
].join(' ');

export const resolveFont = (key: unknown): string =>
  (typeof key === 'string' && FONT_STACKS[key]) || FONT_STACKS[DEFAULT_FONT_KEY];
