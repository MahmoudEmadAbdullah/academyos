export const THEME_FIELDS = `
  _id
  scid
  key
  name
  nameEn
  description
  descriptionEn
  previewUrl
  previewUrlEn
  isDefault
  installsCount
  ratingAverage
  ratingCount
  latestVersion { _id version semver layoutKey layoutVersion designTokens }
`

export const PLATFORM_THEME_FIELDS = `
  _id
  scid
  theme
  themeVersion
  name
  layoutKey
  layoutVersion
  designTokens
  settings
  isActive
  lastPublishedAt
  createdAt
`

export const INSTALLED_THEME_FIELDS = `
  _id
  scid
  name
  named
  hasDraft
  isActive
  createdAt
  lastPublishedAt
  themeKey
  themeName
  themeNameEn
  previewUrl
  previewUrlEn
  version
  semver
  latestSemver
`

export const WIDGET_FIELDS = `
  key
  name
  icon
  maxInstances
  zones
  settingsSchema
  blockSchemas
`

export const PAGE_FIELDS = `
  _id
  scid
  key
  title
  slug
  state
  isSystem
  kind
  allowAdd
  allowRemove
  allowReorder
  sections {
    id
    widget
    visible
    settings
    blocks { id type settings }
  }
`
