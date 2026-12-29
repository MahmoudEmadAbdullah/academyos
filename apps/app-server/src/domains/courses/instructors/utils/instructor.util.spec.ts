import {
  instructorSlugCandidate,
  normalizeInstructorPhoto,
  normalizeInstructorSlug,
  normalizeSubjects,
  uniqueIds,
} from './instructor.util';

describe('instructor.util', () => {
  it('slug من الاسم اللاتيني، والعربي بيرجع null', () => {
    expect(normalizeInstructorSlug('Mona Abdel-Rahman')).toBe('mona-abdel-rahman');
    expect(normalizeInstructorSlug('  Ahmed  Samir!! ')).toBe('ahmed-samir');
    expect(normalizeInstructorSlug('منى عبد الرحمن')).toBeNull();
    expect(normalizeInstructorSlug(42)).toBeNull();
  });

  it('التصادم بيزوّد رقم من غير ما يعدّي الطول', () => {
    expect(instructorSlugCandidate('mona', 1)).toBe('mona');
    expect(instructorSlugCandidate('mona', 3)).toBe('mona-3');
    expect(instructorSlugCandidate('a'.repeat(60), 2).length).toBeLessThanOrEqual(60);
  });

  it('الصورة media:// أو asset:// بس', () => {
    expect(normalizeInstructorPhoto('media://scid://academyos/Media/01H')).toBe('media://scid://academyos/Media/01H');
    expect(normalizeInstructorPhoto('asset://mentor-lilac')).toBe('asset://mentor-lilac');
    expect(normalizeInstructorPhoto('https://evil.example/x.png')).toBeNull();
    expect(normalizeInstructorPhoto('javascript:alert(1)')).toBeNull();
  });

  it('المواد من غير تكرار وبسقف', () => {
    expect(normalizeSubjects(['فيزياء', ' فيزياء ', '', 'Math', 'math'])).toEqual(['فيزياء', 'Math']);
    expect(normalizeSubjects(Array.from({ length: 20 }, (_, i) => `s${i}`))).toHaveLength(8);
    expect(normalizeSubjects('x')).toEqual([]);
  });

  it('المعرّفات من غير تكرار بنفس الترتيب', () => {
    expect(uniqueIds(['b', 'a', 'b', ' '])).toEqual(['b', 'a']);
  });
});
