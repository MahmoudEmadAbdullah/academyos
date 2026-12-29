import { AFFILIATE_FIELDS } from "./fields";

const AFFILIATES = `
  query Affiliates($input: AdminFindAffiliatesInput) {
    affiliates(input: $input) {
      data { ${AFFILIATE_FIELDS} }
      counts { all active suspended closed }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATES;
