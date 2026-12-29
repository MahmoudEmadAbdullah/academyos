const DELETE_INSTRUCTOR = `
  mutation DeleteInstructor($id: ID!) {
    deleteInstructor(id: $id) { success message }
  }
`

export default DELETE_INSTRUCTOR;
