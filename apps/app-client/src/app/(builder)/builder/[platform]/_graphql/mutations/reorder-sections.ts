import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const REORDER_SECTIONS = `
  mutation ReorderSections($input: ApiReorderSectionsInput!) {
    reorderSections(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default REORDER_SECTIONS;
