const SAVE_COMMUNITY_ANSWER = `
  mutation SaveCommunityAnswer($input: ApiSaveCommunityAnswerInput!) {
    saveCommunityAnswer(input: $input) { _id status revisionState }
  }
`;

export default SAVE_COMMUNITY_ANSWER;
