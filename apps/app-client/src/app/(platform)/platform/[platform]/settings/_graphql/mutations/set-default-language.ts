const SET_DEFAULT_LANGUAGE = `
  mutation SetDefaultPlatformLanguage($id: ID!) {
    setDefaultPlatformLanguage(id: $id) { success message }
  }
`

export default SET_DEFAULT_LANGUAGE;
