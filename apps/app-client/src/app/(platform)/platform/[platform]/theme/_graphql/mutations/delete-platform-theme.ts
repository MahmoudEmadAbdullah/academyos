const DELETE_PLATFORM_THEME = `
  mutation DeletePlatformTheme($id: ID!) {
    deletePlatformTheme(id: $id) { success message }
  }
`

export default DELETE_PLATFORM_THEME;
