import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const ADD_SECTION = `
  mutation AddSection($input: ApiAddSectionInput!) {
    addSection(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default ADD_SECTION;
