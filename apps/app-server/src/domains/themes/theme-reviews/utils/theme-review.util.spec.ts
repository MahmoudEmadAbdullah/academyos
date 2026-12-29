import { THEME_REVIEW_COMMENT_MAX, normalizeRating, normalizeReviewComment, summarizeRatings } from './theme-review.util';

describe('normalizeRating', () => {
  it.each([1, 3, 5])('مقبول: %s', (value) => expect(normalizeRating(value)).toBe(value));
  it.each([0, 6, 4.5, -1, '5', null, undefined, Number.NaN])('مرفوض: %s', (value) => expect(normalizeRating(value)).toBeNull());
});

describe('normalizeReviewComment', () => {
  it('بيلمّ المسافات والسطور الفاضية', () => {
    expect(normalizeReviewComment('  قالب   ممتاز \n\n\n\n جدًّا ')).toBe('قالب ممتاز \n\n جدًّا');
  });
  it('بيقصّ على السقف', () => {
    expect(normalizeReviewComment('a'.repeat(THEME_REVIEW_COMMENT_MAX + 50))).toHaveLength(THEME_REVIEW_COMMENT_MAX);
  });
  it('الغايب ← نص فاضي', () => {
    expect(normalizeReviewComment(null)).toBe('');
  });
});

describe('summarizeRatings', () => {
  it('من غير تقييمات', () => {
    expect(summarizeRatings([])).toEqual({ average: 0, count: 0, distribution: [0, 0, 0, 0, 0] });
  });
  it('متوسط بخانة عشرية وتوزيع بالترتيب', () => {
    expect(summarizeRatings([{ _id: 5, count: 2 }, { _id: 4, count: 1 }, { _id: 1, count: 1 }])).toEqual({ average: 3.8, count: 4, distribution: [1, 0, 0, 1, 2] });
  });
  it('نجمة برّه المدى مابتتحسبش', () => {
    expect(summarizeRatings([{ _id: 9, count: 3 }, { _id: 5, count: 1 }]).count).toBe(1);
  });
});
