const ACCEPT_COMMUNITY_ANSWER = `
  mutation AcceptCommunityAnswer($post: ID!, $answer: ID) {
    acceptCommunityAnswer(post: $post, answer: $answer) { acceptedAnswer }
  }
`;

export default ACCEPT_COMMUNITY_ANSWER;
