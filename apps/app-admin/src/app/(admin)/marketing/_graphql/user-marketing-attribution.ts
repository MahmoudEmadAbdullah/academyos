import { SIGNUP } from "./fields";

const USER_MARKETING_ATTRIBUTION = `
  query UserMarketingAttribution($userId: ID!) {
    userMarketingAttribution(userId: $userId) { data { ${SIGNUP} } }
  }
`;

export default USER_MARKETING_ATTRIBUTION;
