import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#0f5c54',
    onPrimary: '#fff8ea',
    bg: '#faf6ee',
    surface: '#f2ebdd',
    ink: '#16211e',
    muted: '#62695f',
    line: '#e2d8c4',
  },
  fonts: {
    body: 'tajawal',
    heading: 'noto-kufi',
  },
  radii: { sm: '6px', md: '10px', lg: '16px' },
  spacing: { section: '84px', gutter: '24px' },
  shadows: {
    card: '0 1px 0 rgb(22 33 30 / 6%), 0 18px 34px -24px rgb(22 33 30 / 34%)',
  },
};
