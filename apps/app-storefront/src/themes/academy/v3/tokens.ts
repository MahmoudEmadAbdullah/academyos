import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#2445d8',
    onPrimary: '#ffffff',
    bg: '#ffffff',
    surface: '#f5f6fa',
    ink: '#0a1022',
    muted: '#5f6678',
    line: '#e6e8ef',
  },
  fonts: {
    body: 'plex-arabic',
    heading: 'readex',
  },
  radii: { sm: '10px', md: '16px', lg: '24px' },
  spacing: { section: '112px', gutter: '24px' },
  shadows: {
    card: '0 1px 2px rgb(10 16 34 / 4%), 0 8px 20px -8px rgb(10 16 34 / 12%), 0 30px 60px -30px rgb(10 16 34 / 22%)',
  },
};
