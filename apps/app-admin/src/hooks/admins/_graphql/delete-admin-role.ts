const DELETE_ADMIN_ROLE = `
  mutation DeleteAdminRole($id: ID!) {
    deleteAdminRole(id: $id) { success message affectedUsers }
  }
`;

export default DELETE_ADMIN_ROLE;
