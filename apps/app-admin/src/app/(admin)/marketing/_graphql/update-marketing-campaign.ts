const UPDATE_MARKETING_CAMPAIGN = `
  mutation UpdateMarketingCampaign($id: ID!, $input: AdminMarketingCampaignInput!) {
    updateMarketingCampaign(id: $id, input: $input) { message data { _id status } }
  }
`;

export default UPDATE_MARKETING_CAMPAIGN;
