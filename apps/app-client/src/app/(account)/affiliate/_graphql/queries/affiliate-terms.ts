const AFFILIATE_TERMS = `
  query AffiliateTerms {
    legalPage(key: "affiliate") {
      page {
        title { ar en }
        lead { ar en }
        updatedAt
        sections { title { ar en } body { ar en } }
      }
    }
  }
`;

export default AFFILIATE_TERMS;
