const REVIEW = `_id rating comment platformName mine updatedAt`;

const THEME_REVIEWS = `
  query ThemeReviews($theme: ID!, $page: Int) {
    themeReviews(theme: $theme, page: $page) {
      canReview
      rating { average count distribution }
      myReview { ${REVIEW} }
      reviews { ${REVIEW} }
      pagination { page totalPages totalItems hasNext }
    }
  }
`;

export default THEME_REVIEWS;
