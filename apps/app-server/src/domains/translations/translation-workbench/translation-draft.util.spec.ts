import { buildDraftPrompt, parseDraftReply } from './translation-draft.util';

describe('parseDraftReply', () => {
  const requested = [
    { id: '0', text: 'ابدأ الآن' },
    { id: '1', text: 'تعلّم [مهارة] جديدة' },
  ];

  it('بيقبل المعرّفات المطلوبة بس', () => {
    const result = parseDraftReply(
      { items: [{ id: '0', text: ' Start now ' }, { id: '7', text: 'Injected' }, { id: '1', text: 'Learn a new [skill]' }] },
      requested,
    );
    expect([...result.entries()]).toEqual([
      ['0', 'Start now'],
      ['1', 'Learn a new [skill]'],
    ]);
  });

  it('بيرمي الفاضي وغير النصّ والطويل بشكل غير معقول', () => {
    const result = parseDraftReply(
      { items: [{ id: '0', text: '' }, { id: '1', text: 42 }, { id: '0', text: 'x'.repeat(5000) }] },
      requested,
    );
    expect(result.size).toBe(0);
  });

  it('ردّ بشكل غلط = لا شيء', () => {
    expect(parseDraftReply(null, requested).size).toBe(0);
    expect(parseDraftReply({ items: 'nope' }, requested).size).toBe(0);
  });
});

describe('buildDraftPrompt', () => {
  it('بيحطّ النصوص JSON ويطلب نفس الشكل', () => {
    const prompt = buildDraftPrompt('ar', 'en', 'أكاديمية', [{ id: '0', text: 'مرحبًا' }]);
    expect(prompt).toContain('from Arabic to English');
    expect(prompt).toContain('{"items":[{"id":"0","text":"مرحبًا"}]}');
  });
});
