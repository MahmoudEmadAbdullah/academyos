import { followUpOf, tagStats } from './exam-report.util';
import { ExamFollowUpReason } from '@academyos/enums';

describe('tagStats', () => {
  it('weighs by score, counts a question once per tag, and puts the weakest first', () => {
    const stats = tagStats([
      { source: 'a', tags: ['قوى', 'حركة'], score: 4, graded: 2, sum: 2 },
      { source: 'b', tags: ['قوى'], score: 1, graded: 2, sum: 2 },
      { source: 'c', tags: ['حركة', ' حركة '], score: 2, graded: 2, sum: 4 },
      { source: 'd', tags: ['طاقة'], score: 3, graded: 0, sum: 0 },
    ]);
    expect(stats.map((row) => row.tag)).toEqual(['قوى', 'حركة', 'طاقة']);
    expect(stats[0]).toMatchObject({
      questions: 2,
      graded: 4,
      successRate: 4 / 10,
    });
    expect(stats[1].successRate).toBeCloseTo(6 / 12);
    expect(stats[2].successRate).toBeNull();
  });
});

describe('followUpOf', () => {
  it('flags low scores and drops, worst first', () => {
    const rows = followUpOf([
      { platformAccount: 'ok', ratio: 0.9, previous: 0.92 },
      { platformAccount: 'low', ratio: 0.4, previous: null },
      { platformAccount: 'drop', ratio: 0.7, previous: 0.9 },
      { platformAccount: 'both', ratio: 0.5, previous: 0.8 },
    ]);
    expect(rows.map((row) => row.platformAccount)).toEqual([
      'low',
      'both',
      'drop',
    ]);
    expect(rows[1].reasons).toEqual([
      ExamFollowUpReason.LOW,
      ExamFollowUpReason.DROPPED,
    ]);
    expect(rows[2].reasons).toEqual([ExamFollowUpReason.DROPPED]);
  });
});
