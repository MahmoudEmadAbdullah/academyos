const DELETE_CLASS_SESSION = `
  mutation DeleteClassSession($id: ID!, $following: Boolean) {
    deleteClassSession(id: $id, following: $following) { success message count }
  }
`;

export default DELETE_CLASS_SESSION;
