import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const ADD_BLOCK = `
  mutation AddBlock($input: ApiAddBlockInput!) {
    addBlock(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default ADD_BLOCK;
