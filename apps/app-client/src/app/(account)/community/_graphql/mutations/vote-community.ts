const VOTE_COMMUNITY = `
  mutation VoteCommunity($input: ApiVoteCommunityInput!) {
    voteCommunity(input: $input) { up down score myVote }
  }
`;

export default VOTE_COMMUNITY;
