export const INSTRUCTOR_FIELDS = `
  _id scid slug name title bio photo photoUrl subjects visible position courses publishedCourses hasAccount
`;

const PLATFORM_INSTRUCTORS = `
  query PlatformInstructors {
    platformInstructors { success message instructors { ${INSTRUCTOR_FIELDS} } }
  }
`

export default PLATFORM_INSTRUCTORS;
