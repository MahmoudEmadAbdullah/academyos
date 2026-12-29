const CLASS_SESSIONS = `
  query ClassSessions($from: DateTime!, $to: DateTime!) {
    classSessions(from: $from, to: $to) {
      success
      message
      sessions {
        _id
        title
        notes
        course { _id name extra }
        group { _id name extra }
        startsAt
        durationMin
        mode
        url
        meetingProvider
        place
        repeating
        remind
        remindedAt
        status
        cancelReason
        template
        exception
        rescheduledFrom
        room
      }
    }
  }
`;

export default CLASS_SESSIONS;
