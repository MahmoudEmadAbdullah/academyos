const AT_RISK_STUDENTS = `
  query AtRiskStudents($input: ApiAtRiskStudentsInput) {
    atRiskStudents(input: $input) {
      success
      message
      cooldownDays
      summary { total high neverStarted inactive expiring }
      students {
        platformAccount
        contact { name email phone }
        reasons level daysInactive daysLeft lastActivityAt endsAt progressPercent lastNudgeAt
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default AT_RISK_STUDENTS;
