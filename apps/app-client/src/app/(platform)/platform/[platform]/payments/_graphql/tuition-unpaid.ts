export const TUITION_UNPAID = `
  query TuitionUnpaid($input: ApiTuitionUnpaidInput) {
    tuitionUnpaid(input: $input) {
      month currency
      summary { students dueMinor decisions expectedMinor collectedMinor }
      courses { course { _id name } students dueMinor }
      rows {
        student name code phone guardianName guardianReachable hasEmail hasWhatsapp state dueMinor arrearsMinor lastEmailAt lastWhatsappAt
        items { charge course { _id name } group { _id name } kind amountMinor paidMinor remainingMinor decision }
      }
    }
  }
`;

export const REMIND_TUITION = `
  mutation RemindTuition($input: ApiRemindTuitionInput!) {
    remindTuition(input: $input) { success message sent results { student status reason whatsappUrl } }
  }
`;
