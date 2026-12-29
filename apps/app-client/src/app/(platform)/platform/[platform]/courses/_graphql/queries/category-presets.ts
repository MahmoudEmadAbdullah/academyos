const CATEGORY_PRESETS = `
  query CategoryPresets {
    categoryPresets {
      success message
      stages { key slug icon name { ar en } grades { number slug name { ar en } short { ar en } } }
    }
  }
`;

export default CATEGORY_PRESETS;
