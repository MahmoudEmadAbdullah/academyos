import { PLATFORM_FIELDS } from "@/lib/graphql/platform-fields";

const UPDATE_LOGO = `
  mutation UpdatePlatformLogo($media: ID!) {
    updatePlatformLogo(media: $media) {
      success
      message
      platform { ${PLATFORM_FIELDS} }
    }
  }
`

export default UPDATE_LOGO;
