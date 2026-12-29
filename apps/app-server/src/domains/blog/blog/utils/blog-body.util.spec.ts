import {
  blogExcerpt,
  blogSearchTerms,
  cleanInline,
  inlinePlain,
  normalizeBlogBody,
  normalizeImageRef,
  readingMinutes,
  safeHref,
  videoIdOf,
  type BlogBlock,
} from './blog-body.util';
import { BLOG_LIMITS } from '@academyos/constants';

const MEDIA = 'media://scid://academyos/Media/01M61SS0W63HR5D0JVYR4T69KB';

const platform = { site: false };
const ID = 'blk_01HZZZZZZZZZZZZZZZZZZZZZZZ';

describe('safeHref', () => {
  it.each([
    ['https://example.com/a', 'https://example.com/a'],
    ['http://example.com', 'http://example.com/'],
    ['/courses/x', '/courses/x'],
  ])('يقبل %s', (input, out) => expect(safeHref(input)).toBe(out));

  it.each(['javascript:alert(1)', 'data:text/html,x', '//evil.com', 'mailto:a@b.c', '', '   ', 'not a url'])('يرفض %s', (input) =>
    expect(safeHref(input)).toBeNull(),
  );
});

describe('cleanInline', () => {
  it('يحوّل الرابط الممنوع لنصّه ويسيب المسموح', () => {
    expect(cleanInline('[اضغط](javascript:alert(1)) و[هنا](https://x.com)')).toBe('اضغط) و[هنا](https://x.com/)');
  });

  it('يشيل حروف التحكّم ويضمّ الأسطر الفاضية', () => {
    expect(cleanInline(' أ\u0000ب\n\n\n\nج ')).toBe('أب\n\nج');
  });

  it('غير النصّ = فاضي', () => expect(cleanInline(42)).toBe(''));
});

describe('inlinePlain', () => {
  it('يشيل التنسيق', () => expect(inlinePlain('**عريض** و*مائل* و[رابط](https://a.b)')).toBe('عريض ومائل ورابط'));
});

describe('normalizeBlogBody', () => {
  it('يشيل الأنواع المجهولة والبلوكات الفاضية', () => {
    const body = normalizeBlogBody(
      [
        { type: 'script', text: '<script>' },
        { type: 'paragraph', text: '   ' },
        { type: 'paragraph', text: 'أهلًا' },
        null,
        'نصّ',
      ],
      platform,
    );
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ type: 'paragraph', text: 'أهلًا' });
  });

  it('يحفظ الـid الصالح ويجدّد المكرّر والغريب', () => {
    const body = normalizeBlogBody(
      [
        { id: ID, type: 'paragraph', text: 'أ' },
        { id: ID, type: 'paragraph', text: 'ب' },
        { id: 'x', type: 'divider' },
      ],
      platform,
    );
    expect(body[0].id).toBe(ID);
    expect(body[1].id).not.toBe(ID);
    expect(body[2].id).toMatch(/^blk_/);
  });

  it('يشيل الحقول اللي مش بتاعة النوع', () => {
    const [block] = normalizeBlogBody([{ type: 'heading', text: 'عنوان', level: 7, src: MEDIA, href: 'https://x' }], platform);
    expect(block).toEqual({ id: block.id, type: 'heading', text: 'عنوان', level: 2 });
  });

  it('الصورة من مكتبة الوسائط بس', () => {
    expect(normalizeBlogBody([{ type: 'image', src: 'https://evil.com/x.png' }], platform)).toHaveLength(0);
    expect(normalizeBlogBody([{ type: 'image', src: MEDIA, alt: 'وصف' }], platform)[0]).toMatchObject({ src: MEDIA, alt: 'وصف' });
  });

  it('مرجع المكتبة بالـscid كامل — الغلاف كان بيختفي بعد الحفظ لأن النمط رفض الشكل الحقيقي', () => {
    expect(normalizeImageRef(MEDIA, false)).toBe(MEDIA);
    expect(normalizeImageRef('media://scid://scholeta/Media/01M2X6GTBBQCJN9YH85ZQ9AM5M', false)).not.toBeNull();
    expect(normalizeImageRef('media://scid://rakiza/Media/01M2X6GTBBQCJN9YH85ZQ9AM5M', false)).not.toBeNull();
    expect(normalizeImageRef('media://scid://academyos/Course/01M61SS0W63HR5D0JVYR4T69KB', false)).toBeNull();
    expect(normalizeImageRef('media://scid://evil/Media/01M61SS0W63HR5D0JVYR4T69KB', false)).toBeNull();
    expect(normalizeImageRef(`${MEDIA}/../x`, false)).toBeNull();
    expect(normalizeImageRef(MEDIA, true)).toBeNull();
  });

  it('الفيديو بالمعرّف — من الرابط أو مباشرة', () => {
    const [yt, vimeo] = normalizeBlogBody(
      [
        { type: 'video', provider: 'youtube', videoId: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3' },
        { type: 'video', provider: 'vimeo', videoId: 'https://vimeo.com/123456789' },
      ],
      platform,
    );
    expect(yt.videoId).toBe('dQw4w9WgXcQ');
    expect(vimeo.videoId).toBe('123456789');
    expect(normalizeBlogBody([{ type: 'video', provider: 'evil', videoId: 'x' }], platform)).toHaveLength(0);
  });

  it('صورة أكاديمي أو إس من مجلّدها بس', () => {
    const site = { site: true };
    expect(normalizeBlogBody([{ type: 'image', src: 'site://public/site/blog/a1b2c3.webp' }], site)).toHaveLength(1);
    expect(normalizeBlogBody([{ type: 'image', src: 'site://public/users/x/avatar.png' }], site)).toHaveLength(0);
    expect(normalizeBlogBody([{ type: 'image', src: MEDIA }], site)).toHaveLength(0);
    expect(normalizeBlogBody([{ type: 'image', src: 'site://public/site/blog/a1b2c3.webp' }], platform)).toHaveLength(0);
  });

  it('بلوك الكورس للمنصّات بس', () => {
    const course = { type: 'course', course: 'a'.repeat(24) };
    expect(normalizeBlogBody([course], platform)).toHaveLength(1);
    expect(normalizeBlogBody([course], { site: true })).toHaveLength(0);
    expect(normalizeBlogBody([{ type: 'course', course: 'not-an-id' }], platform)).toHaveLength(0);
  });

  it('الدعوة لازم ليها عنوان وزرار ورابط صالح', () => {
    expect(normalizeBlogBody([{ type: 'cta', title: 'ابدأ', label: 'سجّل', href: 'javascript:x' }], platform)).toHaveLength(0);
    expect(normalizeBlogBody([{ type: 'cta', title: 'ابدأ', label: 'سجّل', href: '/account/login' }], platform)).toHaveLength(1);
  });

  it('القايمة والأسئلة بتتقصّ وبتشيل الفاضي', () => {
    const [list, faq] = normalizeBlogBody(
      [
        { type: 'list', items: ['أ', '', 'ب\nج', 5] },
        { type: 'faq', faq: [{ q: 'س', a: 'ج' }, { q: '', a: 'x' }] },
      ],
      platform,
    );
    expect(list.items).toEqual(['أ', 'ب ج']);
    expect(faq.faq).toEqual([{ q: 'س', a: 'ج' }]);
  });

  it('الكود بيحفظ المسافات', () => {
    const [code] = normalizeBlogBody([{ type: 'code', language: 'JS', text: '\n  if (a) {\n    b();\n  }\n\n' }], platform);
    expect(code.text).toBe('  if (a) {\n    b();\n  }');
    expect(code.language).toBe('js');
  });

  it('سقف عدد البلوكات', () => {
    const many = Array.from({ length: BLOG_LIMITS.blocks + 10 }, () => ({ type: 'divider' }));
    expect(normalizeBlogBody(many, platform)).toHaveLength(BLOG_LIMITS.blocks);
  });

  it('غير مصفوفة = فاضي', () => expect(normalizeBlogBody({ type: 'paragraph' }, platform)).toEqual([]));
});

describe('videoIdOf', () => {
  it.each([
    ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ])('%s', (url, id) => expect(videoIdOf('youtube', url)).toBe(id));
});

const block = (type: BlogBlock['type'], extra: Partial<BlogBlock> = {}): BlogBlock => ({ id: ID, type, ...extra });

describe('blogExcerpt', () => {
  it('من الفقرات بس ومن غير تنسيق', () => {
    expect(blogExcerpt([block('heading', { text: 'عنوان' }), block('paragraph', { text: '**مرحبًا** بكم' })])).toBe('مرحبًا بكم');
  });

  it('بيقصّ على كلمة', () => {
    const text = 'كلمة '.repeat(200);
    const excerpt = blogExcerpt([block('paragraph', { text })], 50);
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(51);
    expect(excerpt).not.toMatch(/كلم…$/);
  });
});

describe('readingMinutes', () => {
  it('أقلّه دقيقة', () => expect(readingMinutes([])).toBe(1));
  it('بعدد الكلمات', () => {
    const text = 'كلمة '.repeat(900);
    expect(readingMinutes([block('paragraph', { text })])).toBe(5);
  });
});

describe('blogSearchTerms', () => {
  it('يشيل التشكيل ويوحّد الهمزات ويشيل التكرار', () => {
    expect(blogSearchTerms('المنصّة', 'أحمد إبراهيم', 'المنصة')).toBe('المنصه احمد ابراهيم');
  });
});
