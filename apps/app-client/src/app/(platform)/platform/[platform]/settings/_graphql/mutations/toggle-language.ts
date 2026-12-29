const TOGGLE_LANGUAGE = `
  mutation TogglePlatformLanguage($input: ApiTogglePlatformLanguageInput!) {
    togglePlatformLanguage(input: $input) { success message }
  }
`

export default TOGGLE_LANGUAGE;
