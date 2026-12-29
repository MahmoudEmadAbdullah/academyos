import { PLATFORM_FIELDS } from "@/lib/graphql/platform-fields";

const UPDATE_SUBDOMAIN = `
  mutation UpdatePlatformSubdomain($subdomain: String!) {
    updatePlatformSubdomain(subdomain: $subdomain) {
      success
      message
      platform { ${PLATFORM_FIELDS} }
    }
  }
`

export default UPDATE_SUBDOMAIN;
