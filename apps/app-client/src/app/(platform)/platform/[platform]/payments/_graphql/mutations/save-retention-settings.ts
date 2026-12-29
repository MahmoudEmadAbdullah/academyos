const SAVE_RETENTION_SETTINGS = `
  mutation SaveRetentionSettings($input: ApiRetentionSettingsInput!) {
    saveRetentionSettings(input: $input) { success message checkoutAutoRemind }
  }
`

export default SAVE_RETENTION_SETTINGS;
