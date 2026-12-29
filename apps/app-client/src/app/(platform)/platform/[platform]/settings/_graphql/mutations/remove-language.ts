const REMOVE_LANGUAGE = `
  mutation RemovePlatformLanguage($id: ID!) {
    removePlatformLanguage(id: $id) { success message }
  }
`

export default REMOVE_LANGUAGE;
