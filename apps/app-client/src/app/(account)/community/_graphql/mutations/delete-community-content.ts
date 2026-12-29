const DELETE_COMMUNITY_CONTENT = `
  mutation DeleteCommunityContent($input: ApiCommunityTargetInput!) {
    deleteCommunityContent(input: $input) { success }
  }
`;

export default DELETE_COMMUNITY_CONTENT;
