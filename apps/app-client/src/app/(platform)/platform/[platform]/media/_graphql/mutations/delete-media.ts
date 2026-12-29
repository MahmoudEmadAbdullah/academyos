const DELETE_MEDIA = `
  mutation DeleteMedia($id: ID!) {
    deleteMedia(id: $id) { success message }
  }
`

export default DELETE_MEDIA;
