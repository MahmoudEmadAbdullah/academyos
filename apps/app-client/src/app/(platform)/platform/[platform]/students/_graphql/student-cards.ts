const CARD = `_id name code version token svg groups { _id name }`;

export const STUDENT_CARDS = `
  query StudentCards($input: ApiStudentCardsInput) {
    studentCards(input: $input) { skipped cards { ${CARD} } }
  }
`;

export const REISSUE_STUDENT_CARD = `
  mutation ReissueStudentCard($student: ID!) {
    reissueStudentCard(student: $student) { success message card { ${CARD} } }
  }
`;

export const SCAN_STUDENT_CARD = `
  mutation ScanStudentCard($input: ApiScanStudentCardInput!) {
    scanStudentCard(input: $input) {
      error
      student { _id name code status }
      attendance { state rejection session title courseTitle startsAt status lateMinutes checkedInAt }
    }
  }
`;
