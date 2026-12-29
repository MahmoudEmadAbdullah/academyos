export function lessonCompletion(input: { hasHomework: boolean; homeworkSubmitted: boolean; contentDone: boolean }): boolean {
  return input.hasHomework ? input.homeworkSubmitted : input.contentDone;
}
