import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#2346d8',
    onPrimary: '#ffffff',
    bg: '#f8f9fd',
    surface: '#ffffff',
    ink: '#151a2e',
    muted: '#666d85',
    line: '#e3e6ef',
  },
  fonts: {
    body: 'tajawal',
    heading: 'baloo',
  },
  radii: { sm: '11px', md: '18px', lg: '30px' },
  spacing: { section: '72px', gutter: '24px' },
  shadows: {
    card: '0 0 0 1px rgb(20 20 60 / 7%), 0 14px 30px -24px rgb(20 20 60 / 35%)',
  },
};
