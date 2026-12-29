const DELETE_THEME_REVIEW = `
  mutation DeleteThemeReview($theme: ID!) {
    deleteThemeReview(theme: $theme) { success message }
  }
`;

export default DELETE_THEME_REVIEW;
