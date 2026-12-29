const CONFIRM_AVATAR_UPLOAD = `
  mutation ConfirmAvatarUpload($input: ApiConfirmAvatarUploadInput!) {
    confirmAvatarUpload(input: $input) {
      success
      message
      user { _id avatar avatarUrl }
    }
  }
`;

export default CONFIRM_AVATAR_UPLOAD;
