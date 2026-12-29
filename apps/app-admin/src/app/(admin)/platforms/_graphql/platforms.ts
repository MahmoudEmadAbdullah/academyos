export const PLATFORMS = `
  query Platforms($input: AdminFindAllPlatformsInput) {
    platforms(input: $input) {
      data {
        _id name subdomain url status internal createdAt
        logo { fileUrl }
        owner { _id fullname email phone }
        settings { country { name } currency { currencyCode } }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export const PLATFORM = `
  query Platform($id: ID!, $billing: Boolean!) {
    platform(id: $id) {
      platform { _id name subdomain url description status createdAt owner { _id fullname email phone } settings { country { name } currency { currencyCode } } }
    }
    platformDomains(platform: $id) { data { _id domain verified enabled primary ssl } }
    platformMembers(platform: $id, input: { limit: 50 }) { data { _id status acceptedAt user { _id fullname email phone } role { _id key title } } pagination { totalItems } }
    platformLanguages(platform: $id) { data { _id locale isDefault published language { code title nativeName } } }
    platformMediaUsage(platform: $id) { usage { usedBytes quotaBytes files } }
    platformBilling(platform: $id) @include(if: $billing) {
      billing {
        state active planKey startsAt endsAt ownerBalanceMinor
        entitlements { key kind group enabled limit used label { ar en } }
        overrides { key enabled limit reason expiresAt }
      }
    }
  }
`;

export const SET_PLATFORM_STATUS = `
  mutation SetPlatformStatus($input: AdminSetPlatformStatusInput!) { setPlatformStatus(input: $input) { success message platform { _id status } } }
`;

export const SET_PLATFORM_INTERNAL = `
  mutation SetPlatformInternal($input: AdminSetPlatformInternalInput!) { setPlatformInternal(input: $input) { success message platform { _id internal } } }
`;
