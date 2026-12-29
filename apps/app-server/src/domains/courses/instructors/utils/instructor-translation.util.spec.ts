import { joinSubjects, splitSubjects, translateInstructor } from './instructor-translation.util';

describe('instructor-translation.util', () => {
  const fields = (map: Record<string, string>) => (path: string) => map[path];

  it('بيترجم الموجود ويسيب الباقي بالأصل', () => {
    const row = translateInstructor({ name: 'منى', title: 'مدرّسة فيزياء', bio: 'نبذة', subjects: ['فيزياء'] }, fields({ name: 'Mona' }));
    expect(row).toEqual({ name: 'Mona', title: 'مدرّسة فيزياء', bio: 'نبذة', subjects: ['فيزياء'] });
  });

  it('المواد بتتقسم بالفاصلتين', () => {
    const row = translateInstructor({ name: 'منى', subjects: ['فيزياء', 'كيمياء'] }, fields({ subjects: 'Physics, Chemistry' }));
    expect(row.subjects).toEqual(['Physics', 'Chemistry']);
    expect(splitSubjects('أ، ب ,ج')).toEqual(['أ', 'ب', 'ج']);
    expect(joinSubjects(['أ', 'ب'])).toBe('أ، ب');
  });

  it('مابيضيفش حقل مش موجود في الهدف (كارت الكورس مالوش نبذة)', () => {
    const card: { name: string; bio?: string | null } = { name: 'منى' };
    translateInstructor(card, fields({ bio: 'Bio' }));
    expect('bio' in card).toBe(false);
  });
});
