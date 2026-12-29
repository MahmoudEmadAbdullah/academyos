import { DEAL_FIELDS } from "./fields";

const CRM_PIPELINE = `
  query CrmPipeline($input: AdminCrmPipelineInput) {
    crmPipeline(input: $input) {
      data {
        stage probability count amountMinor weightedMinor
        deals { ${DEAL_FIELDS} contactName stale }
      }
    }
  }
`;

export default CRM_PIPELINE;
