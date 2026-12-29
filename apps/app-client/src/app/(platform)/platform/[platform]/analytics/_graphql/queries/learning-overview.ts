const LEARNING_OVERVIEW = `
  query LearningOverview($period: AnalyticsPeriod) {
    learningOverview(period: $period) {
      totals { exams homework graded pending average readyUnreleased }
      exams { exam title kind delivery closesAt submitted graded pending average open readyUnreleased weakestTag weakestRate }
      tags { tag questions graded successRate }
      students { platformAccount name average exams }
    }
  }
`;

export default LEARNING_OVERVIEW;
