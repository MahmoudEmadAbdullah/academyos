const ADD_LANGUAGE = `
  mutation AddPlatformLanguage($input: ApiAddPlatformLanguageInput!) {
    addPlatformLanguage(input: $input) { success message }
  }
`

export default ADD_LANGUAGE;
