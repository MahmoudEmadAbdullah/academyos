import { PROGRAM_FIELDS } from "./fields";

const AFFILIATE_PROGRAM_SETTINGS = `
  query AffiliateProgramSettings {
    affiliateProgramSettings { program { ${PROGRAM_FIELDS} } }
  }
`;

export default AFFILIATE_PROGRAM_SETTINGS;
