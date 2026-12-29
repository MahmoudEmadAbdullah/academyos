const PLATFORM_ACTIONS = `
  query PlatformActions {
    platformActions { success message data { title description domains { title description actions { action description } } } }
  }
`

export default PLATFORM_ACTIONS;
