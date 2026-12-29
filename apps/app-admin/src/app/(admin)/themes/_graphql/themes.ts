const THEME_FIELDS = `
  _id key name nameEn description descriptionEn tags { ar en } demoUrl status isDefault hidden platformsUsing installsCount ratingAverage ratingCount coverUrl hasCover coverUrlEn hasCoverEn createdAt
  latestVersion { _id version semver layoutKey layoutVersion status publishedAt }
`;

export const THEMES = `
  query Themes { themes { themes { ${THEME_FIELDS} } } }
`;

export const THEME = `
  query Theme($id: ID!) {
    theme(id: $id) { theme { ${THEME_FIELDS} } }
    themeVersions(theme: $id) {
      versions {
        _id version semver layoutKey layoutVersion status publishedAt platformsUsing createdAt
        widgetCatalog { key name maxInstances zones }
        pages { key title slug kind sections }
      }
    }
  }
`;

export const CREATE_THEME = `
  mutation CreateTheme($input: AdminCreateThemeInput!) { createTheme(input: $input) { success message theme { _id } } }
`;

export const UPDATE_THEME = `
  mutation UpdateTheme($input: AdminUpdateThemeInput!) { updateTheme(input: $input) { success message theme { _id } } }
`;

export const SET_DEFAULT_THEME = `
  mutation SetDefaultTheme($theme: ID!) { setDefaultTheme(theme: $theme) { success message theme { _id } } }
`;

export const ARCHIVE_THEME = `
  mutation ArchiveTheme($theme: ID!) { archiveTheme(theme: $theme) { success message theme { _id } } }
`;

export const CREATE_THEME_VERSION = `
  mutation CreateThemeVersion($input: AdminCreateThemeVersionInput!) { createThemeVersion(input: $input) { success message version { _id } } }
`;

export const PUBLISH_THEME_VERSION = `
  mutation PublishThemeVersion($version: ID!) { publishThemeVersion(version: $version) { success message version { _id } } }
`;

export const CREATE_THEME_COVER_UPLOAD = `
  mutation CreateThemeCoverUpload($input: AdminThemeCoverUploadInput!) {
    createThemeCoverUpload(input: $input) { uploadUrl key expiresInSec }
  }
`;

export const SET_THEME_COVER = `
  mutation SetThemeCover($input: AdminSetThemeCoverInput!) { setThemeCover(input: $input) { success message theme { _id coverUrl hasCover coverUrlEn hasCoverEn } } }
`;

export const SET_THEME_HIDDEN = `
  mutation SetThemeHidden($input: AdminSetThemeHiddenInput!) { setThemeHidden(input: $input) { success message theme { _id hidden } } }
`;

export const PREVIEW_THEME_VERSION = `
  mutation PreviewThemeVersion($version: ID!) { previewThemeVersion(version: $version) { success message url platform expiresInSec } }
`;

export const THEME_REVIEWS = `
  query ThemeReviews($theme: ID!, $page: Int) {
    themeReviews(theme: $theme, page: $page) {
      distribution
      data { _id rating comment updatedAt platform { _id name subdomain } }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export const REMOVE_THEME_REVIEW = `mutation RemoveThemeReview($id: ID!) { removeThemeReview(id: $id) { success message } }`;
