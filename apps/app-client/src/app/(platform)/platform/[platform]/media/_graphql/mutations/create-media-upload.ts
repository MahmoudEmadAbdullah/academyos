const CREATE_MEDIA_UPLOAD = `
  mutation CreateMediaUpload($input: ApiCreateMediaUploadInput!) {
    createMediaUpload(input: $input) {
      success
      message
      uploadUrl
      expiresInSec
      media { _id file fileUrl kind status mimetype }
    }
  }
`

export default CREATE_MEDIA_UPLOAD;
