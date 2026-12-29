import { PLATFORM_FIELDS } from "@/lib/graphql/platform-fields";

const UPDATE_PLATFORM = `
  mutation UpdatePlatform($input: ApiUpdatePlatformInput!) {
    updatePlatform(input: $input) {
      success
      message
      platform { ${PLATFORM_FIELDS} }
    }
  }
`

export default UPDATE_PLATFORM;
