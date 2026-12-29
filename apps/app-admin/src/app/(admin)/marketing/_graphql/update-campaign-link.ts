const UPDATE_CAMPAIGN_LINK = `
  mutation UpdateCampaignLink($id: ID!, $input: AdminUpdateCampaignLinkInput!) {
    updateCampaignLink(id: $id, input: $input) { message data { _id status } }
  }
`;

export default UPDATE_CAMPAIGN_LINK;
