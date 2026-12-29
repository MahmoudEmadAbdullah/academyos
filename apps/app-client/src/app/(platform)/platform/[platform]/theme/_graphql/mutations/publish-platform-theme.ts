const PUBLISH_PLATFORM_THEME = `
  mutation PublishPlatformTheme($id: ID!) {
    publishPlatformTheme(id: $id) {
      success
      message
      platformTheme { _id name isActive }
    }
  }
`

export default PUBLISH_PLATFORM_THEME;
