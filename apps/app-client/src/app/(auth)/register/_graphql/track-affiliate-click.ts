const TRACK_AFFILIATE_CLICK = `
  mutation TrackAffiliateClick($code: String!) {
    trackAffiliateClick(code: $code) { success }
  }
`;

export default TRACK_AFFILIATE_CLICK;
