import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { RenderPageService } from './render-page.service';
import { ThemePageKind, ThemePageState } from '@academyos/enums';

const PLATFORM = '6aaeb248eafeb5feea991383';
const OTHER = '6aada0c98114bf57f2b846da';
const COPY = '6aaeb248eafeb5feea991399';

const page = (key: string, state: ThemePageState, widget: string, extra: Record<string, unknown> = {}) => ({
  key,
  state,
  title: key,
  slug: key === 'home' ? '/' : key.endsWith('-group') ? `@${key.replace('-group', '')}` : `/${key}`,
  kind: key.endsWith('-group') ? ThemePageKind.GROUP : ThemePageKind.PAGE,
  sections: [{ id: `sec_${key}_${widget}`, widget, visible: true, settings: {}, blocks: [] }],
  seo: {},
  ...extra,
});

const PUBLISHED = [
  page('home', ThemePageState.PUBLISHED, 'hero'),
  page('about', ThemePageState.PUBLISHED, 'rich-text'),
  page('header-group', ThemePageState.PUBLISHED, 'site-header'),
  page('footer-group', ThemePageState.PUBLISHED, 'site-footer'),
  page('blog', ThemePageState.PUBLISHED, 'blog-feed', { kind: ThemePageKind.TEMPLATE, slug: '@blog' }),
];
const DRAFTS = [page('home', ThemePageState.DRAFT, 'banner'), page('header-group', ThemePageState.DRAFT, 'announcement-bar')];

function build(tokenPlatform = PLATFORM) {
  const pagesCalls: ThemePageState[] = [];
  const service = new RenderPageService(
    { findOne: jest.fn(async () => ({ _id: COPY, platform: PLATFORM, layoutKey: 'academy', layoutVersion: 3, designTokens: {} })) } as never,
    { execute: jest.fn(async () => ({ _id: PLATFORM, name: 'P', subdomain: 'p' })) } as never,
    { execute: jest.fn(async () => ({ _id: COPY, platform: PLATFORM, layoutKey: 'academy', layoutVersion: 3, designTokens: {} })) } as never,
    { verify: jest.fn(() => ({ platform: tokenPlatform, platformTheme: null })) } as never,
    { execute: jest.fn(async () => []) } as never,
    { execute: jest.fn(async (value: unknown) => value) } as never,
    { execute: jest.fn(async () => ({ groupsOrder: ['header-group', 'main', 'footer-group'], pages: [] })) } as never,
    {
      execute: jest.fn(async (_id: unknown, state: ThemePageState) => {
        pagesCalls.push(state);
        return state === ThemePageState.DRAFT ? DRAFTS : PUBLISHED;
      }),
    } as never,
    { execute: jest.fn(async () => undefined), catalogSize: jest.fn(async () => 0) } as never,
    { hasFeature: jest.fn(async () => false) } as never,
    { execute: jest.fn(async () => undefined) } as never,
    { links: jest.fn(async () => []) } as never,
    { execute: jest.fn(async () => undefined) } as never,
  );
  return { service, pagesCalls };
}

const widgets = (result: Awaited<ReturnType<RenderPageService['execute']>>) => ({
  page: result.page.sections.map((section) => section.widget),
  groups: Object.fromEntries(result.groups.map((group) => [group.key, group.sections.map((section) => section.widget)])),
});

describe('RenderPageService — اختيار الصفحة', () => {
  it('الزائر: المنشور بس، ومفيش استعلام مسوّدات أصلًا', async () => {
    const { service, pagesCalls } = build();
    const result = await service.execute('p.academyos.example', '/');
    expect(widgets(result)).toEqual({ page: ['hero'], groups: { 'header-group': ['site-header'], 'footer-group': ['site-footer'] } });
    expect(pagesCalls).toEqual([ThemePageState.PUBLISHED]);
  });

  it('المعاينة: مسوّدة الصفحة ومسوّدة المجموعة، والمجموعة اللي مالهاش مسوّدة بالمنشور', async () => {
    const { service } = build();
    const result = await service.execute('p.academyos.example', '/', 'token');
    expect(widgets(result)).toEqual({ page: ['banner'], groups: { 'header-group': ['announcement-bar'], 'footer-group': ['site-footer'] } });
  });

  it('المعاينة: صفحة من غير مسوّدة بتترسم بالمنشور', async () => {
    const { service } = build();
    expect(widgets(await service.execute('p.academyos.example', '/about', 'token')).page).toEqual(['rich-text']);
  });

  it('المسار لازم يكون لصفحة منشورة — المجموعة ومسار مش موجود ٤٠٤', async () => {
    const { service } = build();
    await expect(service.execute('p.academyos.example', '/no-such-page', 'token')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.execute('p.academyos.example', '@header')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('توكن منصّة تانية على النطاق ده مرفوض', async () => {
    const { service } = build(OTHER);
    await expect(service.execute('p.academyos.example', '/', 'token')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('صفحة القالب بمفتاحها، وتثبيت مالوش الصفحة بياخد القسم المقفول لوحده', async () => {
    const { service } = build();
    expect(widgets(await service.executeTemplate('p.academyos.example', 'blog')).page).toEqual(['blog-feed']);
    expect(widgets(await service.executeTemplate('p.academyos.example', 'article')).page).toEqual(['article-body']);
  });
});
