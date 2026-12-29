const UPDATE_PROFILE = `
  mutation UpdateProfile($input: ApiUpdateProfileInput!) {
    updateProfile(input: $input) {
      success
      message
      user { _id fullname email phone avatar avatarUrl role gender dateOfBirth language country emailVerified phoneVerified activated blocked lastSeen createdAt }
    }
  }
`;

export default UPDATE_PROFILE;
