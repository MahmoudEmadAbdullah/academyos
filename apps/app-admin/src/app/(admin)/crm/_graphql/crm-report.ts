const CRM_REPORT = `
  query CrmReport($input: AdminCrmReportInput) {
    crmReport(input: $input) {
      data {
        from to minSample
        funnel { contacts assigned touched withinSla reached paid firstTouchMedianMinutes slaRate reachRate paidRate }
        bySource { source funnel { contacts assigned touched withinSla reached paid firstTouchMedianMinutes slaRate reachRate paidRate } }
        activities { kind count reached }
        deals {
          won lost winRate wonCashMinor sourcedCashMinor influencedCashMinor
          lostByReason { reason count }
          openCount openAmountMinor openWeightedMinor
        }
        reps { userId name funnel { contacts assigned touched withinSla reached paid firstTouchMedianMinutes slaRate reachRate paidRate } activities won lost winRate wonCashMinor }
      }
    }
  }
`;

export default CRM_REPORT;
