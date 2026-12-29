const LESSON_HEATMAP = `
  query LessonHeatmap($lesson: ID!) {
    lessonHeatmap(lesson: $lesson) {
      success
      message
      data {
        lesson { _id title }
        durationSec viewers completed averagePercent endPercent sampled
        buckets { atSec viewers stopped replays }
        biggestDrop { atSec students }
        skipped { atSec students }
        mostReplayed { atSec times students }
        tracked
        checkpoints { atSec question }
      }
    }
  }
`

export default LESSON_HEATMAP;
