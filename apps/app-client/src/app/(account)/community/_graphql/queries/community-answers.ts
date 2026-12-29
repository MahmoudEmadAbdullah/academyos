import { COMMUNITY_ANSWER_FIELDS } from "../fields";

const COMMUNITY_ANSWERS = `
  query CommunityAnswers($post: ID!, $page: Int!) {
    communityAnswers(post: $post, page: $page) {
      answers { hasMore items { ${COMMUNITY_ANSWER_FIELDS} } }
    }
  }
`;

export default COMMUNITY_ANSWERS;
