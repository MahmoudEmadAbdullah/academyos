const MODERATE_COURSE_REVIEW = `
  mutation ModerateCourseReview($id: ID!, $status: ApiCourseReviewStatus!) {
    moderateCourseReview(id: $id, status: $status) { success message review { _id status moderatedAt } }
  }
`;

export default MODERATE_COURSE_REVIEW;
