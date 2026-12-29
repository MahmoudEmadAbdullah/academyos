const REORDER_COURSE_CATEGORIES = `
  mutation ReorderCourseCategories($parent: ID, $ids: [ID!]!) {
    reorderCourseCategories(parent: $parent, ids: $ids) { success message }
  }
`;

export default REORDER_COURSE_CATEGORIES;
