const MOVE_COURSES_TO_CATEGORY = `
  mutation MoveCoursesToCategory($courses: [ID!]!, $categories: [ID!]!) {
    moveCoursesToCategory(courses: $courses, categories: $categories) { success message }
  }
`;

export default MOVE_COURSES_TO_CATEGORY;
