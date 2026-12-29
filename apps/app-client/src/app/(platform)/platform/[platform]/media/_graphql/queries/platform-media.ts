import { MEDIA_FIELDS } from "../media-fields";

const PLATFORM_MEDIA = `
  query PlatformMedia($input: ApiFindPlatformMediaInput) {
    platformMedia(input: $input) {
      success
      message
      data { ${MEDIA_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_MEDIA;
