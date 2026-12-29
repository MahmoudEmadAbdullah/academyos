const MARKETING_OPTIONS = `
  query MarketingOptions {
    marketingOptions { data { sources mediums heardFrom segments students contentKinds audienceKinds windows defaultWindow minSample shortUrlBase linkHosts } }
  }
`;

export default MARKETING_OPTIONS;
