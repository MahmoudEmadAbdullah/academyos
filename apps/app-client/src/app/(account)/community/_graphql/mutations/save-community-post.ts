const SAVE_COMMUNITY_POST = `
  mutation SaveCommunityPost($input: ApiSaveCommunityPostInput!) {
    saveCommunityPost(input: $input) { _id status revisionState }
  }
`;

export default SAVE_COMMUNITY_POST;
