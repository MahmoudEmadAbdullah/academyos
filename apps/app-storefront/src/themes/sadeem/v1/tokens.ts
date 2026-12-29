import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#7a5cff',
    onPrimary: '#ffffff',
    bg: '#0d0a1e',
    surface: '#171230',
    ink: '#f4f1ff',
    muted: '#aea7cc',
    line: '#2d2552',
  },
  fonts: {
    body: 'almarai',
    heading: 'cairo',
  },
  radii: { sm: '12px', md: '20px', lg: '32px' },
  spacing: { section: '92px', gutter: '24px' },
  shadows: {
    card: '0 30px 70px -34px rgb(0 0 0 / 80%)',
  },
};
