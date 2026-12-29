import { COMMUNITY_CARD_FIELDS } from "../fields";

const COMMUNITY_POSTS = `
  query CommunityPosts($input: ApiCommunityPostsInput) {
    communityPosts(input: $input) {
      total hasMore
      items { ${COMMUNITY_CARD_FIELDS} }
    }
  }
`;

export default COMMUNITY_POSTS;
