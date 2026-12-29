import { CATEGORY_FIELDS } from "../category-fields";

const SAVE_COURSE_CATEGORY = `
  mutation SaveCourseCategory($input: ApiSaveCourseCategoryInput!) {
    saveCourseCategory(input: $input) { success message category { ${CATEGORY_FIELDS} } }
  }
`;

export default SAVE_COURSE_CATEGORY;
