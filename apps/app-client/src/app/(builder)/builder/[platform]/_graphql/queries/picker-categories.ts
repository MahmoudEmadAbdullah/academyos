const PICKER_CATEGORIES = `
  query PickerCategories {
    courseCategories {
      success
      message
      categories { _id parent name shortName hidden publishedCourses position }
    }
  }
`

export default PICKER_CATEGORIES;
