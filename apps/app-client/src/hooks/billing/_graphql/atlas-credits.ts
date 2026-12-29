const ATLAS_CREDITS = `
  query AtlasCredits {
    atlasCredits {
      success message
      credits { limit used extra remaining resetsAt tokensPerCredit }
    }
  }
`;

export default ATLAS_CREDITS;
