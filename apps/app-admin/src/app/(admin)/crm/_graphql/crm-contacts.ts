import { CONTACT_FIELDS } from "./fields";

const CRM_CONTACTS = `
  query CrmContacts($input: AdminCrmContactsInput) {
    crmContacts(input: $input) {
      data {
        rows { ${CONTACT_FIELDS} }
        total page limit
        counts { mine pool waiting overdue }
      }
    }
  }
`;

export default CRM_CONTACTS;
