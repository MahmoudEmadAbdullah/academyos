export const PLATFORM_SCALARS = `
  _id
  scid
  name
  description
  subdomain
  url
  status
  owner
  createdAt
  subdomainChangedAt
`

export const PLATFORM_LIST_SUMMARY = `
  theme { themeName lastPublishedAt }
  stats { students courses revenue30dMinor }
`

export const PLATFORM_REFS = `
  logo { _id fileUrl }
  settings {
    country { _id name code }
    currency { _id currencyCode currencySymbol }
  }
`

export const PLATFORM_FIELDS = `${PLATFORM_SCALARS}${PLATFORM_REFS}`;
