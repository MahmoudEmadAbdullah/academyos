import { COMMUNITY_MEMBER_FIELDS } from "../fields";

const COMMUNITY_FOLLOWS = `
  query CommunityFollows($member: ID!, $kind: String!, $page: Int) {
    communityFollows(member: $member, kind: $kind, page: $page) {
      hasMore
      items { following mine member { ${COMMUNITY_MEMBER_FIELDS} } }
    }
  }
`;

export default COMMUNITY_FOLLOWS;
