import { COMMUNITY_OWN_FIELDS } from "../fields";

const MY_COMMUNITY_ANSWERS = `
  query MyCommunityAnswers($page: Int) {
    myCommunityAnswers(page: $page) {
      total hasMore
      items { _id excerpt accepted score createdAt post { _id title } own { ${COMMUNITY_OWN_FIELDS} } }
    }
  }
`;

export default MY_COMMUNITY_ANSWERS;
