import { digestOf, fieldState, readPath, sectionTextFields, translatableKeys, writePath } from './translation.util';
import { TranslationFieldState, TranslationSource } from '@academyos/enums';

describe('translatableKeys', () => {
  it('بالنوع مش بالاسم، و`translatable: false` بيستثني', () => {
    expect(
      translatableKeys({
        heading: { type: 'text' },
        body: { type: 'textarea' },
        color: { type: 'color' },
        link: { type: 'url' },
        code: { type: 'text', translatable: false },
      }),
    ).toEqual(['heading', 'body']);
  });
});

describe('sectionTextFields', () => {
  it('حقول القسم والبلوكات بمساراتها، والفاضي مالوش مكان', () => {
    const widget = {
      settingsSchema: { title: { type: 'text' }, image: { type: 'media' } },
      blockSchemas: { item: { settingsSchema: { label: { type: 'text' } } } },
    };
    const section = {
      settings: { title: 'مرحبًا', image: 'media://x' },
      blocks: [
        { id: 'blk_1', type: 'item', settings: { label: 'أ' } },
        { id: 'blk_2', type: 'item', settings: { label: '  ' } },
      ],
    };
    expect(sectionTextFields(section, widget)).toEqual([
      { path: 'settings.title', value: 'مرحبًا' },
      { path: 'blocks.blk_1.label', value: 'أ' },
    ]);
  });
});

describe('readPath / writePath', () => {
  it('بيقرا ويكتب مسارات بنقط، ومابيخترعش وسيط ناقص', () => {
    const target: Record<string, any> = { seo: { title: 'قديم' } };
    writePath(target, 'seo.title', 'New');
    writePath(target, 'missing.title', 'X');
    expect(readPath(target, 'seo.title')).toBe('New');
    expect(target.missing).toBeUndefined();
  });
});

describe('fieldState', () => {
  const source = 'ابدأ الآن';
  it('ناقص · قديم · مسوّدة · تمام', () => {
    expect(fieldState(source, undefined)).toBe(TranslationFieldState.MISSING);
    expect(fieldState(source, { digest: digestOf('نصّ تاني'), source: TranslationSource.HUMAN })).toBe(
      TranslationFieldState.OUTDATED,
    );
    expect(fieldState(source, { digest: digestOf(source), source: TranslationSource.AI })).toBe(TranslationFieldState.DRAFT);
    expect(fieldState(source, { digest: digestOf(` ${source} `), source: TranslationSource.HUMAN })).toBe(
      TranslationFieldState.DONE,
    );
  });
});
