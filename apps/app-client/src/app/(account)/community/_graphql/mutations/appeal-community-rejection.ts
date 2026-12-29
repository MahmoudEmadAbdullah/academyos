const APPEAL_COMMUNITY_REJECTION = `
  mutation AppealCommunityRejection($input: ApiCommunityTargetInput!) {
    appealCommunityRejection(input: $input) { success }
  }
`;

export default APPEAL_COMMUNITY_REJECTION;
