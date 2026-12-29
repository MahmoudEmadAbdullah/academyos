import { isPublished, normalizeSlug, normalizeTags, pickRelated, postState, slugCandidate, slugFromTitle } from './blog-post.util';
import { BLOG_LIMITS } from '@academyos/constants';
import { BlogPostState } from '@academyos/enums';

const now = new Date('2026-10-28T10:00:00Z');

describe('postState', () => {
  it.each([
    [null, BlogPostState.DRAFT],
    [new Date('2026-10-28T10:00:00Z'), BlogPostState.PUBLISHED],
    [new Date('2026-10-28T09:59:59Z'), BlogPostState.PUBLISHED],
    [new Date('2026-10-28T10:00:01Z'), BlogPostState.SCHEDULED],
  ])('%s', (publishedAt, state) => expect(postState(publishedAt, now)).toBe(state));
});

describe('isPublished', () => {
  it('المحذوفة مش ظاهرة حتى لو منشورة', () => {
    expect(isPublished({ publishedAt: new Date('2026-01-01'), deleted: true }, now)).toBe(false);
    expect(isPublished({ publishedAt: new Date('2026-01-01'), deleted: false }, now)).toBe(true);
  });
  it('المجدولة مش ظاهرة لحد ميعادها', () => {
    expect(isPublished({ publishedAt: new Date('2026-11-01') }, now)).toBe(false);
  });
});

describe('normalizeSlug', () => {
  it.each([
    ['Hello World!', 'hello-world'],
    ['ملخّص الباب الرابع', 'ملخص-الباب-الرابع'],
    ['  --a--b--  ', 'a-b'],
    ['', null],
    ['!!!', null],
  ])('%s', (input, out) => expect(normalizeSlug(input)).toBe(out));

  it('بسقف الطول ومن غير شرطة في الآخر', () => {
    const slug = normalizeSlug('ab-'.repeat(60))!;
    expect(slug.length).toBeLessThanOrEqual(BLOG_LIMITS.slug);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('slugFromTitle · slugCandidate', () => {
  it('عنوان مالوش حروف = كود', () => expect(slugFromTitle('؟؟')).toMatch(/^post-[0-9a-f]{6}$/));
  it('الرقم في الآخر', () => {
    expect(slugCandidate('abc', 1)).toBe('abc');
    expect(slugCandidate('abc', 3)).toBe('abc-3');
    expect(slugCandidate('a'.repeat(BLOG_LIMITS.slug), 2).length).toBe(BLOG_LIMITS.slug);
  });
});

describe('normalizeTags', () => {
  it('يشيل المكرّر والفاضي ويحفظ أول شكل', () => {
    expect(normalizeTags(['#فيزياء', 'فيزياء', '  ', 'Math', 'math', 5])).toEqual([
      { slug: 'فيزياء', label: 'فيزياء' },
      { slug: 'math', label: 'Math' },
    ]);
  });
  it('بسقف', () => expect(normalizeTags(Array.from({ length: 30 }, (_, i) => `t${i}`))).toHaveLength(BLOG_LIMITS.tags));
});

describe('pickRelated', () => {
  const at = (day: number) => new Date(2026, 0, day);
  const current = { id: 'x', category: 'c1', tags: ['a', 'b'] };
  it('الوسوم ثم القسم ثم الأحدث', () => {
    const ids = pickRelated(
      current,
      [
        { id: 'x', category: 'c1', tags: ['a', 'b'], publishedAt: at(9) },
        { id: 'new', category: 'c2', tags: [], publishedAt: at(8) },
        { id: 'cat', category: 'c1', tags: [], publishedAt: at(1) },
        { id: 'tag', category: 'c2', tags: ['a'], publishedAt: at(2) },
        { id: 'both', category: 'c1', tags: ['a', 'b'], publishedAt: at(3) },
      ],
      3,
    );
    expect(ids).toEqual(['both', 'tag', 'cat']);
  });
});
