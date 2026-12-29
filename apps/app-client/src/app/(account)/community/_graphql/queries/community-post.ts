import { COMMUNITY_ANSWER_FIELDS, COMMUNITY_CARD_FIELDS } from "../fields";

const COMMUNITY_POST = `
  query CommunityPost($id: ID!) {
    communityPost(id: $id) {
      post {
        ${COMMUNITY_CARD_FIELDS}
        body editedAt mine myVote following acceptedAnswer
        answers { hasMore items { ${COMMUNITY_ANSWER_FIELDS} } }
      }
    }
  }
`;

export default COMMUNITY_POST;
