import {
  buildCategoryTree,
  categoryPlacementError,
  categoryScope,
  countCategoryCourses,
  normalizeCategoryCover,
  normalizeCategoryIcon,
  normalizeCategorySlug,
  presetCategories,
  resolveLevelLabels,
  uniqueCategoryIds,
  visibleCategoryIds,
} from './category.util';
import { translateCategory } from './category-translation.util';
import { toStoreCategory } from './category-present.util';
import { CourseCatalogPreset } from '@academyos/enums';

const row = (id: string, parent: string | null = null, extra: Record<string, unknown> = {}) => ({ _id: id, parent, position: 0, ...extra });

describe('buildCategoryTree', () => {
  it('orders roots and children by position then creation', () => {
    const rows = [
      row('b', null, { position: 1 }),
      row('a', null, { position: 0 }),
      row('a2', 'a', { position: 1 }),
      row('a1', 'a', { position: 0, createdAt: new Date(1000) }),
      row('a0', 'a', { position: 0, createdAt: new Date(0) }),
    ];
    const tree = buildCategoryTree(rows);
    expect(tree.map((node) => node.row._id)).toEqual(['a', 'b']);
    expect(tree[0].children.map((child) => child._id)).toEqual(['a0', 'a1', 'a2']);
  });

  it('drops orphans and third-level rows', () => {
    const tree = buildCategoryTree([row('a'), row('a1', 'a'), row('deep', 'a1'), row('lost', 'gone')]);
    expect(tree.flatMap((node) => [node.row._id, ...node.children.map((child) => child._id)])).toEqual(['a', 'a1']);
  });
});

describe('visibleCategoryIds / categoryScope', () => {
  const rows = [row('sec'), row('s1', 'sec'), row('s2', 'sec', { hidden: true }), row('prep', null, { hidden: true }), row('p1', 'prep')];

  it('hides a child under a hidden parent', () => {
    expect([...visibleCategoryIds(rows)].sort()).toEqual(['s1', 'sec']);
  });

  it('parent scope includes children; child scope is itself plus stage-wide courses', () => {
    expect(categoryScope(rows, 'sec')).toEqual(['sec', 's1', 's2']);
    expect(categoryScope(rows, 's1')).toEqual(['s1', 'sec']);
  });

  it('respects the visible set — hidden category means empty, not everything', () => {
    const visible = visibleCategoryIds(rows);
    expect(categoryScope(rows, 'sec', visible)).toEqual(['sec', 's1']);
    expect(categoryScope(rows, 'prep', visible)).toEqual([]);
    expect(categoryScope(rows, 'missing')).toEqual([]);
  });
});

describe('countCategoryCourses', () => {
  const rows = [row('sec'), row('s1', 'sec'), row('s2', 'sec'), row('code')];

  it('rolls children up into the parent without double counting, and stage courses into every grade', () => {
    const counts = countCategoryCourses(rows, [
      { _id: 'c1', categories: ['s1', 's2'] },
      { _id: 'c2', categories: ['s2'] },
      { _id: 'c3', categories: ['sec'] },
      { _id: 'c4', categories: [] },
      { _id: 'c5', categories: ['deleted-category'] },
    ]);
    expect(Object.fromEntries(counts)).toEqual({ sec: 3, s1: 2, s2: 3, code: 0 });
  });
});

describe('categoryPlacementError', () => {
  it('allows top level and placing under a root', () => {
    expect(categoryPlacementError({ id: null, parentId: null, parent: null, hasChildren: false })).toBeNull();
    expect(categoryPlacementError({ id: 'x', parentId: 'root', parent: row('root'), hasChildren: false })).toBeNull();
  });

  it('rejects a third level, self, missing parent, and moving a parent under another', () => {
    expect(categoryPlacementError({ id: 'x', parentId: 'child', parent: row('child', 'root'), hasChildren: false })).toBe('PARENT_IS_CHILD');
    expect(categoryPlacementError({ id: 'x', parentId: 'x', parent: row('x'), hasChildren: false })).toBe('PARENT_IS_SELF');
    expect(categoryPlacementError({ id: 'x', parentId: 'other', parent: null, hasChildren: false })).toBe('PARENT_NOT_FOUND');
    expect(categoryPlacementError({ id: 'x', parentId: 'root', parent: row('root'), hasChildren: true })).toBe('HAS_CHILDREN');
  });
});

describe('normalizers', () => {
  it('builds latin slugs and gives up on arabic', () => {
    expect(normalizeCategorySlug('  Python & Data ')).toBe('python-data');
    expect(normalizeCategorySlug('الصف الثالث')).toBeNull();
  });

  it('accepts known icons and library covers only', () => {
    expect(normalizeCategoryIcon('atom')).toBe('atom');
    expect(normalizeCategoryIcon('<svg>')).toBeNull();
    expect(normalizeCategoryCover('media://scid://academyos/Media/01H')).toBe('media://scid://academyos/Media/01H');
    expect(normalizeCategoryCover('javascript:alert(1)')).toBeNull();
    expect(normalizeCategoryCover('https://evil.example/x.png')).toBeNull();
  });

  it('dedupes ids and keeps order', () => {
    expect(uniqueCategoryIds(['b', 'a', 'b', ' ', null])).toEqual(['b', 'a']);
  });
});

describe('resolveLevelLabels', () => {
  it('uses the preset defaults and keeps saved non-empty labels', () => {
    expect(resolveLevelLabels(CourseCatalogPreset.SCHOOL, null).two).toEqual({ ar: 'الصف', en: 'Grade' });
    expect(resolveLevelLabels(undefined, null).one.ar).toBe('التصنيف');
    const labels = resolveLevelLabels(CourseCatalogPreset.SCHOOL, { levelOne: { ar: 'السنة', en: '' }, levelTwo: null });
    expect(labels.one).toEqual({ ar: 'السنة', en: 'Stage' });
  });
});

describe('presetCategories', () => {
  it('plants chosen stages in catalog order with chosen grades only', () => {
    const plan = presetCategories(
      [
        { key: 'secondary', grades: [3] },
        { key: 'prep' },
        { key: 'unknown' },
      ],
      'ar',
    );
    expect(plan.map((stage) => stage.slug)).toEqual(['prep', 'secondary']);
    expect(plan[0].children).toHaveLength(3);
    expect(plan[1].children).toEqual([{ slug: 'secondary-3', name: 'الصف الثالث الثانوي', shortName: 'ثالثة ثانوي' }]);
  });

  it('writes names in the platform language', () => {
    const [stage] = presetCategories([{ key: 'primary', grades: [1] }], 'en');
    expect(stage.name).toBe('Primary stage');
    expect(stage.children[0]).toEqual({ slug: 'primary-1', name: 'Primary 1', shortName: 'P1' });
  });
});

describe('translateCategory', () => {
  it('translates the short name together with the name when there is no real short name', () => {
    const card = toStoreCategory({ _id: 'x', slug: 's', name: 'الصف الثالث' });
    expect(card.shortName).toBe('الصف الثالث');
    translateCategory(card, (path) => (path === 'name' ? 'Grade 3' : undefined));
    expect(card).toMatchObject({ name: 'Grade 3', shortName: 'Grade 3' });
  });

  it('keeps an explicit short name translation', () => {
    const card = toStoreCategory({ _id: 'x', slug: 's', name: 'الصف الثالث', shortName: 'ثالثة' });
    translateCategory(card, (path) => ({ name: 'Grade 3', shortName: 'G3' })[path]);
    expect(card).toMatchObject({ name: 'Grade 3', shortName: 'G3' });
  });

  it('never exposes previous slugs or hidden state', () => {
    const card = toStoreCategory({ _id: 'x', slug: 'sec-3', name: 'n', previousSlugs: ['old'], hidden: true } as never);
    expect(Object.keys(card)).not.toContain('previousSlugs');
    expect(Object.keys(card)).not.toContain('hidden');
    expect(card.href).toBe('/courses?category=sec-3');
  });
});
