'use client';

import { createContext, useContext, useMemo } from 'react';
import { formatFor, type Format } from './format';
import { getMessages, type Messages } from './messages';

interface ClientI18n {
  locale: string;
  m: Messages;
  f: Format;
}

const I18nContext = createContext<ClientI18n | null>(null);

export function I18nProvider({ locale, children }: { locale: string; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, m: getMessages(locale), f: formatFor(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): ClientI18n {
  return useContext(I18nContext) ?? { locale: 'ar', m: getMessages('ar'), f: formatFor('ar') };
}
