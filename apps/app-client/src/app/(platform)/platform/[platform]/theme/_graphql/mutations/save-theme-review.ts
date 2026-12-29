const SAVE_THEME_REVIEW = `
  mutation SaveThemeReview($input: ApiSaveThemeReviewInput!) {
    saveThemeReview(input: $input) { success message }
  }
`;

export default SAVE_THEME_REVIEW;
