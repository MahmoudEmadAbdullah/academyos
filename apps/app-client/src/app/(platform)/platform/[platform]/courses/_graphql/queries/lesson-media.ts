const LESSON_MEDIA = `
  query LessonMedia($id: ID!) {
    media(id: $id) {
      success
      message
      media { _id file kind sizeInBytes stream { status durationSec heights error } }
    }
  }
`

export default LESSON_MEDIA;
