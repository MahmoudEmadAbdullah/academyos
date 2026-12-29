import type { DesignTokens } from '@/types/platform';

export const defaultTokens: DesignTokens = {
  colors: {
    primary: '#e8552d',
    onPrimary: '#ffffff',
    bg: '#fcfcfe',
    surface: '#fbf8f7',
    ink: '#28150f',
    muted: '#766660',
    line: '#ece6e3',
  },
  fonts: {
    body: 'readex',
    heading: 'el-messiri',
  },
  radii: { sm: '12px', md: '22px', lg: '36px' },
  spacing: { section: '84px', gutter: '32px' },
  shadows: {
    card: '0 0 0 1px rgb(40 20 40 / 5%), 0 10px 22px -10px rgb(40 20 40 / 24%)',
  },
};
