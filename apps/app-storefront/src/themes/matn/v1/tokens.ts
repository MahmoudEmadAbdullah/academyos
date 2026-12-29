import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#5fae6e',
    onPrimary: '#0f1433',
    bg: '#f6f6f3',
    surface: '#ffffff',
    ink: '#0f1433',
    muted: '#696c7e',
    line: '#e2e2dc',
  },
  fonts: {
    body: 'plex-arabic',
    heading: 'noto-naskh',
  },
  radii: { sm: '10px', md: '16px', lg: '22px' },
  spacing: { section: '76px', gutter: '32px' },
  shadows: {
    card: '0 1px 0 rgb(20 20 40 / 4%), 0 22px 40px -30px rgb(20 20 40 / 50%)',
  },
};
