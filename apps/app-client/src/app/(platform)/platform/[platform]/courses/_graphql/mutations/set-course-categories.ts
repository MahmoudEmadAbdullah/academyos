const SET_COURSE_CATEGORIES = `
  mutation SetCourseCategories($course: ID!, $categories: [ID!]!) {
    setCourseCategories(course: $course, categories: $categories) { success message course categories }
  }
`;

export default SET_COURSE_CATEGORIES;
