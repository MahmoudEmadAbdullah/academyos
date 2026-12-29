import { lessonCompletion } from './lesson-completion.util';

describe('lessonCompletion', () => {
  it('درس بواجب: التسليم هو الإتمام — مشاهدة ٢٠٪ وتسليم = خلص', () => {
    expect(lessonCompletion({ hasHomework: true, homeworkSubmitted: true, contentDone: false })).toBe(true);
  });
  it('درس بواجب: مشاهدة كاملة من غير تسليم = لسه', () => {
    expect(lessonCompletion({ hasHomework: true, homeworkSubmitted: false, contentDone: true })).toBe(false);
  });
  it('درس من غير واجب: القاعدة القديمة', () => {
    expect(lessonCompletion({ hasHomework: false, homeworkSubmitted: false, contentDone: true })).toBe(true);
    expect(lessonCompletion({ hasHomework: false, homeworkSubmitted: false, contentDone: false })).toBe(false);
  });
});
