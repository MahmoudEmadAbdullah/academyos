const CREATE_CAMPAIGN_LINK = `
  mutation CreateCampaignLink($input: AdminCreateCampaignLinkInput!) {
    createCampaignLink(input: $input) { message data { _id slug shortUrl } }
  }
`;

export default CREATE_CAMPAIGN_LINK;
