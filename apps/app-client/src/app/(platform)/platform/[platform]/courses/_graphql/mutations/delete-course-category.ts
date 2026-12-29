const DELETE_COURSE_CATEGORY = `
  mutation DeleteCourseCategory($id: ID!) {
    deleteCourseCategory(id: $id) { success message }
  }
`;

export default DELETE_COURSE_CATEGORY;
