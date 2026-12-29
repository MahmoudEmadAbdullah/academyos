const RENAME_PLATFORM_THEME = `
  mutation RenamePlatformTheme($id: ID!, $name: String!) {
    renamePlatformTheme(id: $id, name: $name) {
      success
      message
      platformTheme { _id name }
    }
  }
`

export default RENAME_PLATFORM_THEME;
