const CONFIRM_MEDIA_UPLOAD = `
  mutation ConfirmMediaUpload($input: ApiConfirmMediaUploadInput!) {
    confirmMediaUpload(input: $input) {
      success
      message
      media { _id file fileUrl kind status width height durationSec }
    }
  }
`

export default CONFIRM_MEDIA_UPLOAD;
