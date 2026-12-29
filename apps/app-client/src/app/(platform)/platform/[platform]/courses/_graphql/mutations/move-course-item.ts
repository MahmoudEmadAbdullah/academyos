import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const MOVE_COURSE_ITEM = `
  mutation MoveCourseItem($input: ApiMoveCourseItemInput!) {
    moveCourseItem(input: $input) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default MOVE_COURSE_ITEM;
