const MENU_TARGETS = `
  query MenuTargets {
    themePages { success message data { key title slug kind } }
    platformCourses(input: { limit: 100 }) { success message data { _id title slug status } }
  }
`

export default MENU_TARGETS;
