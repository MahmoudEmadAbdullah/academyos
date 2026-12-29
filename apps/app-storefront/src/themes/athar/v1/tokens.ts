import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#0a9d8f',
    onPrimary: '#ffffff',
    bg: '#ffffff',
    surface: '#f4f8f9',
    ink: '#0b1f2a',
    muted: '#62757d',
    line: '#e3ecee',
  },
  fonts: {
    body: 'alexandria',
    heading: 'alexandria',
  },
  radii: { sm: '14px', md: '24px', lg: '36px' },
  spacing: { section: '80px', gutter: '32px' },
  shadows: {
    card: '0 1px 2px rgb(11 31 42 / 5%), 0 6px 18px rgb(11 31 42 / 6%)',
  },
};
