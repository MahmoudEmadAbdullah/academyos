import { COMMUNITY_CARD_FIELDS, COMMUNITY_MEMBER_FIELDS } from "../fields";

const COMMUNITY_HOME = `
  query CommunityHome {
    communityHome {
      home {
        access staff subscriptionActive
        me {
          displayName showcasePlatform canDownvote bannedUntil bannedPermanently
          platforms { _id name subdomain }
          member { ${COMMUNITY_MEMBER_FIELDS} }
        }
        categories { _id key kind staffOnly openToInactive posts name { ar en } description { ar en } }
        tags { key name { ar en } }
        pinned { ${COMMUNITY_CARD_FIELDS} }
        stats { posts solved members }
      }
    }
  }
`;

export default COMMUNITY_HOME;
