const MEDIA_PICKER = `
  query MediaPicker($input: ApiFindPlatformMediaInput) {
    platformMedia(input: $input) {
      success
      message
      data { _id scid file fileUrl kind durationSec }
    }
  }
`

export default MEDIA_PICKER;
