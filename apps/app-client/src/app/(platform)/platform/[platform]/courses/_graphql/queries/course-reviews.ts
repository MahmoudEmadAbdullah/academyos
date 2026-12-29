const COURSE_REVIEWS = `
  query CourseReviews($input: ApiCourseReviewsInput!) {
    courseReviews(input: $input) {
      success
      message
      total
      page
      pages
      counts { pending approved hidden }
      rating { count average breakdown }
      reviews {
        _id
        rating
        comment
        status
        completed
        student { _id name phone }
        course { _id title slug }
        createdAt
        updatedAt
        moderatedAt
      }
    }
  }
`;

export default COURSE_REVIEWS;
