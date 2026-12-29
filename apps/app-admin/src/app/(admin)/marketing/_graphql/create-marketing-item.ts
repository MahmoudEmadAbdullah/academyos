const CREATE_MARKETING_ITEM = `
  mutation CreateMarketingItem($input: AdminMarketingItemInput!) {
    createMarketingItem(input: $input) { message data { _id code } }
  }
`;

export default CREATE_MARKETING_ITEM;
