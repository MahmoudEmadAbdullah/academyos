import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const REORDER_COURSE_ITEMS = `
  mutation ReorderCourseItems($input: ApiReorderCourseItemsInput!) {
    reorderCourseItems(input: $input) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default REORDER_COURSE_ITEMS;
