const QUOTA_PACKS = `
  query QuotaPacks {
    quotaPacks {
      success message
      packs { key entitlement name { ar en } amount priceMinor }
    }
  }
`;

export default QUOTA_PACKS;
