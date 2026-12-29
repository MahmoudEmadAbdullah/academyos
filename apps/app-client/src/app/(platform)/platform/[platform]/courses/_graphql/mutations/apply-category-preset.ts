const APPLY_CATEGORY_PRESET = `
  mutation ApplyCategoryPreset($input: ApiApplyCategoryPresetInput!) {
    applyCategoryPreset(input: $input) { success message created }
  }
`;

export default APPLY_CATEGORY_PRESET;
