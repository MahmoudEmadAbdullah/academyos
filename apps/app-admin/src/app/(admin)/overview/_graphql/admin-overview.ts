const ADMIN_OVERVIEW = `
  query AdminOverview($from: String, $to: String, $includeInternal: Boolean) {
    adminOverview(from: $from, to: $to, includeInternal: $includeInternal) {
      days
      metrics { key unit total previous series }
      plans { key name { ar en } count }
      internalPlatforms internalUsers
    }
  }
`;

export default ADMIN_OVERVIEW;
