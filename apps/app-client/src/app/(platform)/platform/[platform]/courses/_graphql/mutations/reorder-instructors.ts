const REORDER_INSTRUCTORS = `
  mutation ReorderInstructors($ids: [ID!]!) {
    reorderInstructors(ids: $ids) { success message }
  }
`

export default REORDER_INSTRUCTORS;
