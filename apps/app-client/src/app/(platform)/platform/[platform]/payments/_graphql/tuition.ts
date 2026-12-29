const CHARGE = `_id kind label subscription dueOn month sessionAt course { _id name } group { _id name } amountMinor discountMinor discountReason paidMinor remainingMinor state joinedOn currency`;
export const PAYMENT = `_id receiptNo amountMinor currency createdAt collectedBy reversedAt reverseReason closed lines { charge label month sessionAt amountMinor }`;

export const TUITION_PRICES = `
  query TuitionPrices {
    tuitionPrices { currency prices { _id kind amountMinor course { _id name } group { _id name } } }
  }
`;

export const SAVE_TUITION_PRICE = `
  mutation SaveTuitionPrice($input: ApiTuitionPriceInput!) {
    saveTuitionPrice(input: $input) { success message price { _id } }
  }
`;

export const DELETE_TUITION_PRICE = `
  mutation DeleteTuitionPrice($id: ID!) {
    deleteTuitionPrice(id: $id) { success message }
  }
`;

export const TUITION_SEARCH = `
  query TuitionSearch($search: String!) {
    tuitionSearch(search: $search) { students { _id name code phone } }
  }
`;

export const TUITION_STUDENT = `
  query TuitionStudent($student: ID!) {
    tuitionStudent(student: $student) {
      month currency dueMinor
      student { _id name code phone guardianName guardianPhone groups { _id name } }
      charges { ${CHARGE} }
      payments { ${PAYMENT} }
    }
  }
`;

export const COLLECT_TUITION = `
  mutation CollectTuition($input: ApiCollectTuitionInput!) {
    collectTuition(input: $input) { success message payment { ${PAYMENT} } }
  }
`;

export const SET_TUITION_DISCOUNT = `
  mutation SetTuitionDiscount($charge: ID!, $discountMinor: Int!, $reason: String) {
    setTuitionDiscount(charge: $charge, discountMinor: $discountMinor, reason: $reason) { success message }
  }
`;

export const REVERSE_TUITION_PAYMENT = `
  mutation ReverseTuitionPayment($payment: ID!, $reason: String!) {
    reverseTuitionPayment(payment: $payment, reason: $reason) { success message }
  }
`;
