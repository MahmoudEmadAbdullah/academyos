import type { BlogBlock } from './blog-body.util';
import { blogTranslationPaths, blogTranslationRows, blogTranslationView, foldBlogTranslation } from './blog-translation.util';

const body: BlogBlock[] = [
  { id: 'blk_A', type: 'paragraph', text: 'فقرة' },
  { id: 'blk_B', type: 'list', items: ['أ', 'ب'] },
  { id: 'blk_C', type: 'code', text: 'x = 1' },
  { id: 'blk_D', type: 'faq', faq: [{ q: 'س', a: 'ج' }] },
  { id: 'blk_E', type: 'image', src: 'media://scid://academyos/Media/01M61SS0W63HR5D0JVYR4T69KB', alt: 'صورة' },
];
const post = { title: 'عنوان', excerpt: '', seo: { title: 'ميتا' }, body };

describe('blogTranslationView', () => {
  it('مسارات بـid البلوك، والكود مابيتترجمش', () => {
    const paths = blogTranslationPaths(blogTranslationView(post));
    expect(paths).toEqual(
      expect.arrayContaining(['title', 'seo.title', 'body.blk_A.text', 'body.blk_B.items', 'body.blk_D.faq.0.q', 'body.blk_D.faq.0.a', 'body.blk_E.alt']),
    );
    expect(paths.some((path) => path.startsWith('body.blk_C'))).toBe(false);
    expect(paths).not.toContain('excerpt');
  });

  it('صفوف الشاشة بنفس المسارات', () => {
    const rows = blogTranslationRows(post).map((row) => row.path);
    expect(rows).toEqual(blogTranslationPaths(blogTranslationView(post)));
  });
});

describe('foldBlogTranslation', () => {
  it('يرجّع الترجمة مكانها ويحسب الملخّص من المتن المترجم', () => {
    const view = blogTranslationView(post);
    view.title = 'Title';
    view.body.blk_A.text = 'Paragraph';
    view.body.blk_B.items = 'A\nB';
    view.body.blk_D.faq['0'].q = 'Q';
    const out = foldBlogTranslation(post, view);
    expect(out.title).toBe('Title');
    expect(out.body[0].text).toBe('Paragraph');
    expect(out.body[1].items).toEqual(['A', 'B']);
    expect(out.body[3].faq).toEqual([{ q: 'Q', a: 'ج' }]);
    expect(out.excerpt).toBe('Paragraph');
  });

  it('بنود بعدد مختلف = الأصل', () => {
    const view = blogTranslationView(post);
    view.body.blk_B.items = 'A';
    expect(foldBlogTranslation(post, view).body[1].items).toEqual(['أ', 'ب']);
  });
});
