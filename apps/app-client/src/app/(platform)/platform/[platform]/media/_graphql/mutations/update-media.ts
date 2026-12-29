import { MEDIA_FIELDS } from "../media-fields";

const UPDATE_MEDIA = `
  mutation UpdateMedia($input: ApiUpdateMediaInput!) {
    updateMedia(input: $input) {
      success
      message
      media { ${MEDIA_FIELDS} }
    }
  }
`

export default UPDATE_MEDIA;
