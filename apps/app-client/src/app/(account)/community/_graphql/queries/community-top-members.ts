import { COMMUNITY_MEMBER_FIELDS } from "../fields";

const COMMUNITY_TOP_MEMBERS = `
  query CommunityTopMembers {
    communityTopMembers {
      items { points following member { ${COMMUNITY_MEMBER_FIELDS} } }
    }
  }
`;

export default COMMUNITY_TOP_MEMBERS;
