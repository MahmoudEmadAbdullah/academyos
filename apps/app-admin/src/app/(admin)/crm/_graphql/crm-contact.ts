import { CONTACT_FIELDS, DEAL_FIELDS, TASK_FIELDS } from "./fields";

const CRM_CONTACT = `
  query CrmContact($id: ID!) {
    crmContact(id: $id) {
      data {
        contact { ${CONTACT_FIELDS} }
        qualification { segment students problem decisionMaker }
        notes
        sourceDetail { heardFrom campaign medium referral }
        history { at by { id name } field from to reason }
        account { createdAt lastSeen phoneVerified emailVerified }
        platforms {
          id name subdomain status createdAt stage coursesPublished studentsTotal
          subscription { planName state daysLeft endsAt autoRenew }
        }
        payments { at kind cashMinor platformId reversed }
        inbounds { kind topic at }
        activities { id kind outcome body at actor { id name } edited editable dealId }
        tasks { ${TASK_FIELDS} }
        deals { ${DEAL_FIELDS} }
      }
    }
  }
`;

export default CRM_CONTACT;
