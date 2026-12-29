import { PLATFORM_LEGAL_LIMITS } from 'src/shared/constants';
import { platformLegalTemplate } from './platform-legal.template';
import { PLATFORM_LEGAL_KEYS } from '@academyos/constants';

describe('platformLegalTemplate', () => {
  for (const key of PLATFORM_LEGAL_KEYS) {
    for (const locale of ['ar', 'en']) {
      it(`${key} · ${locale} fits the save limits`, () => {
        const page = platformLegalTemplate(key, locale, 'أكاديمية النور');
        const limits = PLATFORM_LEGAL_LIMITS;
        expect(page.title && page.headline).toBeTruthy();
        expect(page.headline.length).toBeLessThanOrEqual(limits.title);
        expect(page.lead.length).toBeLessThanOrEqual(limits.lead);
        expect(page.sections.length).toBeGreaterThan(0);
        expect(page.sections.length).toBeLessThanOrEqual(limits.sections);
        for (const section of page.sections) {
          expect(section.title).toBeTruthy();
          expect(section.body).toBeTruthy();
          expect(section.body.length).toBeLessThanOrEqual(limits.body);
        }
        expect(JSON.stringify(page.sections).length).toBeLessThanOrEqual(limits.total);
      });
    }
  }

  it('uses the platform name and the locale', () => {
    expect(platformLegalTemplate('privacy', 'en', 'Noor').headline).toContain('Noor');
    expect(platformLegalTemplate('terms', 'ar', 'النور').title).toBe('الشروط والأحكام');
    expect(platformLegalTemplate('terms', 'fr', ' ').headline).toBe('شروط استخدام هذه المنصّة');
  });

  it('keeps both locales section-aligned', () => {
    for (const key of PLATFORM_LEGAL_KEYS) {
      expect(platformLegalTemplate(key, 'ar', 'x').sections.length).toBe(platformLegalTemplate(key, 'en', 'x').sections.length);
    }
  });
});
