const CREATE_AVATAR_UPLOAD = `
  mutation CreateAvatarUpload($input: ApiCreateAvatarUploadInput!) {
    createAvatarUpload(input: $input) { success message uploadUrl key expiresInSec }
  }
`;

export default CREATE_AVATAR_UPLOAD;
