import { greeting, practiceCopy } from './run-practice-reminders.service';

describe('practiceCopy بالإنجليزي', () => {
  it('نفس الحالات التلاتة باللغتين', () => {
    expect(practiceCopy({ kind: 'comeback', idleDays: 3 } as never, 'en').lines[0]).toBe('You have not practiced for 3 days.');
    expect(practiceCopy({ kind: 'streak', streak: 1 } as never, 'en').title).toBe("Today's practice is waiting");
    expect(practiceCopy({ kind: 'streak', streak: 5 } as never, 'en').lines[0]).toContain('5 days in a row');
    expect(practiceCopy({ kind: 'streak', streak: 5 } as never).title).toBe('حافظ على سلسلة تدريبك اليوم');
  });

  it('التحية بالاسم ومن غيره', () => {
    expect(greeting('Sara', 'en')).toBe('Hi Sara,');
    expect(greeting(null, 'ar')).toBe('مرحبًا،');
  });
});
