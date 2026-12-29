const CREATE_LESSON_BANKS = `
  mutation CreateLessonBanks($input: ApiCreateLessonBanksInput!) {
    createLessonBanks(input: $input) { success message created }
  }
`

export default CREATE_LESSON_BANKS;
