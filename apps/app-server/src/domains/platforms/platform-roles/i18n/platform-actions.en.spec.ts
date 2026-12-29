import { PLATFORM_ACTION_GROUPS } from 'src/shared/constants';
import { withRequestLocale } from 'src/shared/i18n/request-locale';
import { FindAllPlatformActionsService } from '../services/find-all-platform-actions.service';
import { PLATFORM_ACTIONS_EN } from './platform-actions.en';

const texts = PLATFORM_ACTION_GROUPS.flatMap((group) => [
  group.title,
  group.description,
  ...group.domains.flatMap((domain) => [domain.title, domain.description, ...domain.actions.map((entry) => entry.description)]),
]).filter((text): text is string => !!text);

describe('platform actions catalog (en)', () => {
  it('كل نصّ في الكتالوج ليه إنجليزي', () => {
    expect(texts.filter((text) => !PLATFORM_ACTIONS_EN[text])).toEqual([]);
  });

  it('مفيش سطر إنجليزي لنصّ اتشال', () => {
    const known = new Set(texts);
    expect(Object.keys(PLATFORM_ACTIONS_EN).filter((text) => !known.has(text))).toEqual([]);
  });

  it('الخدمة بترجّع لغة الطلب، والعربي من غير هيدر', () => {
    const service = new FindAllPlatformActionsService();
    const en = withRequestLocale('en', () => service.execute());
    expect(en[0].title).toBe('Platform management');
    expect(en[0].domains.find((d) => d.title === 'Legal pages')?.actions).toHaveLength(2);
    expect(withRequestLocale(undefined, () => service.execute())[0].title).toBe('إدارة المنصة');
  });
});
