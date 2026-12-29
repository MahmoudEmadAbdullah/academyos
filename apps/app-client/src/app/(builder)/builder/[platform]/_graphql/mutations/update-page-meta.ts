import { PAGE_FIELDS } from "@/lib/graphql/theme-fields";

const UPDATE_PAGE_META = `
  mutation UpdatePageMeta($input: ApiUpdatePageMetaInput!) {
    updatePageMeta(input: $input) {
      success
      message
      page { ${PAGE_FIELDS} }
    }
  }
`

export default UPDATE_PAGE_META;
