const ADD_CAMPAIGN_COST = `
  mutation AddCampaignCost($input: AdminAddCampaignCostInput!) {
    addCampaignCost(input: $input) { message data { _id } }
  }
`;

export default ADD_CAMPAIGN_COST;
