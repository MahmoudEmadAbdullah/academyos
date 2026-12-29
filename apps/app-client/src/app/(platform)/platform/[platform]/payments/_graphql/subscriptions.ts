const CHARGE = `_id kind label subscription dueOn month sessionAt course { _id name } group { _id name } amountMinor discountMinor discountReason paidMinor remainingMinor state joinedOn currency`;
const SUB = `
  _id kind billing student studentName studentCode title scope
  courses { _id title slug } group { _id name }
  priceMinor discountPercent discountReason installments { dueOn amountMinor }
  startsAt endsOn accessUntil paidUntil state freezes { from until reason }
  cancelledAt cancelReason note currency dueMinor order createdAt
`;

export const STUDENT_SUBSCRIPTIONS = `
  query StudentSubscriptions($student: ID!) {
    studentSubscriptions(student: $student) { currency graceDays subscriptions { ${SUB} charges { ${CHARGE} } } }
  }
`;

export const PLATFORM_SUBSCRIPTIONS = `
  query PlatformSubscriptions($input: ApiPlatformSubscriptionsInput) {
    platformSubscriptions(input: $input) {
      currency totalFiltered
      counts { total active overdue frozen expiring }
      subscriptions { ${SUB} }
    }
  }
`;

export const SUBSCRIPTION_PLANS = `
  query SubscriptionPlans {
    subscriptionPlans {
      currency graceDays
      sitePlans { _id title scope courses { _id name } priceMinor durationDays active subscribers expiring }
      centerPlans { _id course { _id name } group { _id name } kind amountMinor subscribers overdue }
    }
  }
`;

export const TUITION_SETTINGS = `
  query TuitionSettings { tuitionSettings { settings { linkAccess graceDays sessionAccess } } }
`;

export const SAVE_TUITION_SETTINGS = `
  mutation SaveTuitionSettings($input: ApiTuitionSettingsInput!) {
    saveTuitionSettings(input: $input) { success message settings { linkAccess graceDays sessionAccess } }
  }
`;

export const CREATE_STUDENT_SUBSCRIPTION = `
  mutation CreateStudentSubscription($input: ApiCreateStudentSubscriptionInput!) {
    createStudentSubscription(input: $input) { success message ids }
  }
`;

export const UPDATE_STUDENT_SUBSCRIPTION = `
  mutation UpdateStudentSubscription($id: ID!, $input: ApiUpdateStudentSubscriptionInput!) {
    updateStudentSubscription(id: $id, input: $input) { success message ids }
  }
`;

export const FREEZE_STUDENT_SUBSCRIPTION = `
  mutation FreezeStudentSubscription($id: ID!, $input: ApiFreezeSubscriptionInput!) {
    freezeStudentSubscription(id: $id, input: $input) { success message ids }
  }
`;

export const UNFREEZE_STUDENT_SUBSCRIPTION = `
  mutation UnfreezeStudentSubscription($id: ID!) {
    unfreezeStudentSubscription(id: $id) { success message ids }
  }
`;

export const CANCEL_STUDENT_SUBSCRIPTION = `
  mutation CancelStudentSubscription($id: ID!, $reason: String!) {
    cancelStudentSubscription(id: $id, reason: $reason) { success message ids }
  }
`;
