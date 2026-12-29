import { COMMUNITY_MEMBER_FIELDS } from "../fields";

const COMMUNITY_PROFILE = `
  query CommunityProfile($id: ID!) {
    communityProfile(id: $id) {
      profile {
        bio joinedAt mine following followsMe reputation
        links { kind url }
        member { ${COMMUNITY_MEMBER_FIELDS} }
        topCategories { key posts name { ar en } }
        pending { state reasonCode headline bio links { kind url } }
      }
    }
  }
`;

export default COMMUNITY_PROFILE;
