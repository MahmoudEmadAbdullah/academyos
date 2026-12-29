const LINE = `course { _id name } group { _id name } collectedMinor expectedMinor paidMinor rate owing`;

export const TUITION_REPORT = `
  query TuitionReport($input: ApiTuitionReportInput) {
    tuitionReport(input: $input) {
      from to months currency
      totals { collectedMinor receipts previousMinor change reversedMinor reversed discountMinor discounts expectedMinor paidOfExpectedMinor rate arrearsMinor arrearsStudents }
      daily { day collectedMinor receipts }
      courses { ${LINE} }
      groups { ${LINE} }
      collectors { user name collectedMinor receipts reversed reversedMinor }
      discounts { charge student studentCode course group month amountMinor reason by at }
      arrears { month dueMinor students }
    }
  }
`;
