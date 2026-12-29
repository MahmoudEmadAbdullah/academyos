import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const REORDER_BLOCKS = `
  mutation ReorderBlocks($input: ApiReorderBlocksInput!) {
    reorderBlocks(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default REORDER_BLOCKS;
