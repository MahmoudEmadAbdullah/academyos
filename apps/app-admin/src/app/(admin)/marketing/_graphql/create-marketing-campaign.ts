const CREATE_MARKETING_CAMPAIGN = `
  mutation CreateMarketingCampaign($input: AdminMarketingCampaignInput!) {
    createMarketingCampaign(input: $input) { message data { _id code } }
  }
`;

export default CREATE_MARKETING_CAMPAIGN;
