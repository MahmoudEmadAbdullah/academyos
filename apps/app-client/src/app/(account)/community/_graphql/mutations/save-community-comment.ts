const SAVE_COMMUNITY_COMMENT = `
  mutation SaveCommunityComment($input: ApiSaveCommunityCommentInput!) {
    saveCommunityComment(input: $input) { _id status revisionState }
  }
`;

export default SAVE_COMMUNITY_COMMENT;
