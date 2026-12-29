import { publicReviewerName, summarizeRatings } from './course-rating.util';

describe('summarizeRatings', () => {
  it('المتوسط بخانة عشرية والتوزيع على النجوم', () => {
    expect(summarizeRatings([{ rating: 5, count: 3 }, { rating: 4, count: 1 }, { rating: 1, count: 1 }])).toEqual({
      count: 5,
      average: 4,
      breakdown: [1, 0, 0, 1, 3],
    });
  });

  it('من غير آراء = null مش صفر', () => {
    expect(summarizeRatings([])).toEqual({ count: 0, average: null, breakdown: [0, 0, 0, 0, 0] });
  });

  it('درجات برّه ١–٥ بتتجاهل', () => {
    expect(summarizeRatings([{ rating: 7, count: 2 }, { rating: 0, count: 1 }, { rating: 3, count: 1 }]).average).toBe(3);
  });

  it('بيقرّب لخانة واحدة', () => {
    expect(summarizeRatings([{ rating: 5, count: 2 }, { rating: 4, count: 1 }]).average).toBe(4.7);
  });
});

describe('publicReviewerName', () => {
  it('الاسم الأول وأول حرف من التاني', () => {
    expect(publicReviewerName('محمد أحمد علي')).toBe('محمد أ.');
    expect(publicReviewerName('Sara Mohamed')).toBe('Sara M.');
  });

  it('اسم واحد بيفضل زي ما هو، والفاضي null', () => {
    expect(publicReviewerName('  محمود ')).toBe('محمود');
    expect(publicReviewerName('')).toBeNull();
    expect(publicReviewerName(null)).toBeNull();
  });
});
