import { CATALOG_SETTINGS_FIELDS, CATEGORY_FIELDS } from "../category-fields";

const COURSE_CATEGORIES = `
  query CourseCategories {
    courseCategories {
      success message uncategorized totalCourses
      categories { ${CATEGORY_FIELDS} }
      settings { ${CATALOG_SETTINGS_FIELDS} }
    }
  }
`;

export default COURSE_CATEGORIES;
