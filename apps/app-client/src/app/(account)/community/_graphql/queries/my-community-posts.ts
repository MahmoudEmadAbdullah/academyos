import { COMMUNITY_CARD_FIELDS } from "../fields";

const MY_COMMUNITY_POSTS = `
  query MyCommunityPosts($page: Int) {
    myCommunityPosts(page: $page) {
      total hasMore
      items { ${COMMUNITY_CARD_FIELDS} }
    }
  }
`;

export default MY_COMMUNITY_POSTS;
