import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#d9ae5f',
    onPrimary: '#1a1305',
    bg: '#08080b',
    surface: '#121218',
    ink: '#f4f1ea',
    muted: '#a8a39a',
    line: '#24242c',
  },
  fonts: {
    body: 'alexandria',
    heading: 'alexandria',
  },
  radii: { sm: '10px', md: '14px', lg: '20px' },
  spacing: { section: '112px', gutter: '24px' },
  shadows: {
    card: '0 40px 70px -30px rgb(0 0 0 / 90%)',
  },
};
