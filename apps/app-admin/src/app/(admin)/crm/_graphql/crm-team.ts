const CRM_TEAM = `
  query CrmTeam {
    crmTeam {
      data {
        settings {
          autoAssign activeReps
          businessHours { days startHour endHour }
          slaMinutes { signup contact_form sales_request manual }
        }
        reps { id userId name email active weight dailyCapacity awayUntil away openContacts assignedToday overdueContacts overdueTasks }
      }
    }
  }
`;

export default CRM_TEAM;
