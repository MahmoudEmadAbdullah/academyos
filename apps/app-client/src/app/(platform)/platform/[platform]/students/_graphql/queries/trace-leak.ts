const TRACE_LEAK = `
  query TraceLeak($input: ApiTraceLeakInput!) {
    traceLeak(input: $input) {
      success
      message
      digits
      truncated
      suspects {
        platformAccount name email phone status joinedAt match watchedLesson
        devices { name userAgent ip lastUsedAt active }
        views { lesson title courseTitle watchedSec durationSec lastWatchedAt }
      }
    }
  }
`

export default TRACE_LEAK;
