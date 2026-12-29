import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const UPDATE_BLOCK = `
  mutation UpdateBlock($input: ApiUpdateBlockInput!) {
    updateBlock(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default UPDATE_BLOCK;
