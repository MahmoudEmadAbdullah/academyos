export const COURSE_FIELDS = `
  _id
  scid
  title
  slug
  description
  cover
  status
  access
  certificate
  position
  publishedAt
  updatedAt
  stats { lessons readyLessons durationSec }
  instructors
  categories
`;

export const LESSON_FIELDS = `
  _id scid section title kind media body durationSec preview position ready
  attachments { _id media title }
  checkpoints { _id atSec question options correct }
`;

export const COURSE_OUTLINE_FIELDS = `
  success
  message
  course { ${COURSE_FIELDS} coverUrl }
  sections { _id scid parent title position }
  lessons { ${LESSON_FIELDS} }
`;
