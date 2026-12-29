const GRADE_EXAM_ANSWER = `
  mutation GradeExamAnswer($input: ApiGradeAnswerInput!) {
    gradeExamAnswer(input: $input) {
      success
      message
      id
    }
  }
`

export default GRADE_EXAM_ANSWER;
