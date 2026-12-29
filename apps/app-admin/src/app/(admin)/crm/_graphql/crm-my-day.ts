import { CONTACT_FIELDS, TASK_FIELDS } from "./fields";

const CRM_MY_DAY = `
  query CrmMyDay {
    crmMyDay {
      data {
        urgent { ${CONTACT_FIELDS} }
        tasks { task { ${TASK_FIELDS} } contact { ${CONTACT_FIELDS} } }
        closingTrials { ${CONTACT_FIELDS} }
        untouched { ${CONTACT_FIELDS} }
        stats { activitiesToday reachedToday openDeals wonThisMonth wonCashThisMonthMinor pool }
      }
    }
  }
`;

export default CRM_MY_DAY;
