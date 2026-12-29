export const phoneLengthByCountry: Record<string, number> = {
  EG: 10,
  SA: 9,
  AE: 9,
  JO: 9,
  KW: 8,
  QA: 8,
  BH: 8,
  OM: 8,
  IQ: 10,
  SY: 9,
  LB: 8,
  MA: 9,
  DZ: 9,
  TN: 8,
  SD: 9,
  YE: 9,
  PS: 9,
  LY: 9,
  MR: 8,
  DJ: 8,
  SO: 9,
  KM: 7,
};

export const DEFAULT_COUNTRY_IMAGE = '1727085628719-282594861.webp';

export const DEFAULT_LANGUAGES = [
  { code: 'ar', title: 'Arabic', nativeName: 'العربية', rtl: true, displayOrder: 1 },
  { code: 'en', title: 'English', nativeName: 'English', rtl: false, displayOrder: 2 },
] as const;
