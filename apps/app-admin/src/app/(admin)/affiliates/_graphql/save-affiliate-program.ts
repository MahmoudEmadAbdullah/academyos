import { PROGRAM_FIELDS } from "./fields";

const SAVE_AFFILIATE_PROGRAM = `
  mutation SaveAffiliateProgram($input: AdminSaveAffiliateProgramInput!) {
    saveAffiliateProgram(input: $input) { success message program { ${PROGRAM_FIELDS} } }
  }
`;

export default SAVE_AFFILIATE_PROGRAM;
