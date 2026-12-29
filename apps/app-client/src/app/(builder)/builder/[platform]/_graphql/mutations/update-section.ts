import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const UPDATE_SECTION = `
  mutation UpdateSection($input: ApiUpdateSectionInput!) {
    updateSection(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default UPDATE_SECTION;
