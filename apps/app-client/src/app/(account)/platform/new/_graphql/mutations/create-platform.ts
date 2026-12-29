import { PLATFORM_FIELDS } from "@/lib/graphql/platform-fields";

const CREATE_PLATFORM = `
  mutation CreatePlatform($input: ApiCreatePlatformInput!) {
    createPlatform(input: $input) {
      success
      message
      platform { ${PLATFORM_FIELDS} }
    }
  }
`;

export default CREATE_PLATFORM;
