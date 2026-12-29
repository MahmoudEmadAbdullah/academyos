const UPDATE_MARKETING_ITEM = `
  mutation UpdateMarketingItem($id: ID!, $input: AdminMarketingItemInput!) {
    updateMarketingItem(id: $id, input: $input) { message data { _id status } }
  }
`;

export default UPDATE_MARKETING_ITEM;
