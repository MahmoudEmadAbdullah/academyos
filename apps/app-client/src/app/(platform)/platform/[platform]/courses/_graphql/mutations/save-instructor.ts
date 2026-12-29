import { INSTRUCTOR_FIELDS } from "../queries/platform-instructors";

const SAVE_INSTRUCTOR = `
  mutation SaveInstructor($input: ApiSaveInstructorInput!) {
    saveInstructor(input: $input) { success message instructor { ${INSTRUCTOR_FIELDS} } }
  }
`

export default SAVE_INSTRUCTOR;
