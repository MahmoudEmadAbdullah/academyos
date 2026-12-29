import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const REMOVE_BLOCK = `
  mutation RemoveBlock($input: ApiRemoveBlockInput!) {
    removeBlock(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default REMOVE_BLOCK;
