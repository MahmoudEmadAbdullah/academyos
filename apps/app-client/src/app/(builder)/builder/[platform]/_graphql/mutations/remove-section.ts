import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const REMOVE_SECTION = `
  mutation RemoveSection($input: ApiRemoveSectionInput!) {
    removeSection(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default REMOVE_SECTION;
