import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const TOGGLE_SECTION = `
  mutation ToggleSection($input: ApiToggleSectionInput!) {
    toggleSection(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default TOGGLE_SECTION;
