const SAVE_COMMUNITY_PROFILE = `
  mutation SaveCommunityProfile($input: ApiSaveCommunityProfileInput!) {
    saveCommunityProfile(input: $input) { success }
  }
`;

export default SAVE_COMMUNITY_PROFILE;
