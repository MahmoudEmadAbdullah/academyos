const VOID_CAMPAIGN_COST = `
  mutation VoidCampaignCost($id: ID!) {
    voidCampaignCost(id: $id) { message data { _id voidedAt } }
  }
`;

export default VOID_CAMPAIGN_COST;
