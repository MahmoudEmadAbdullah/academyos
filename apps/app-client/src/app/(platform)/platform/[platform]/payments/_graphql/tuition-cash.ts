import { PAYMENT } from "./tuition";

const CLOSE = `_id closeNo status collectorId collector currency from to receipts reversed expectedMinor countedMinor diffMinor
  denominations { valueMinor count } note confirmedAt confirmedBy confirmNote reopenedAt reopenedBy reopenReason actionable`;

export const TUITION_CASH_DRAWER = `
  query TuitionCashDrawer {
    tuitionCashDrawer { currency receipts reversed expectedMinor from to payments { _id receiptNo amountMinor createdAt reversedAt student studentName studentCode } }
  }
`;

export const TUITION_CASH_CLOSES = `
  query TuitionCashCloses($input: ApiTuitionCashClosesInput) {
    tuitionCashCloses(input: $input) {
      currency manager
      overview { month pending pendingMinor monthCountedMinor monthDiffMinor monthShortCount }
      openDrawers { collector name receipts expectedMinor from }
      closes { ${CLOSE} }
    }
  }
`;

export const TUITION_CASH_CLOSE = `
  query TuitionCashClose($id: ID!) {
    tuitionCashClose(id: $id) { close { ${CLOSE} } payments { ${PAYMENT} } studentNames }
  }
`;

export const CLOSE_TUITION_CASH = `
  mutation CloseTuitionCash($input: ApiCloseTuitionCashInput!) {
    closeTuitionCash(input: $input) { success message close { ${CLOSE} } payments { ${PAYMENT} } studentNames }
  }
`;

export const CONFIRM_TUITION_CASH_CLOSE = `
  mutation ConfirmTuitionCashClose($id: ID!, $note: String) {
    confirmTuitionCashClose(id: $id, note: $note) { success message close { ${CLOSE} } }
  }
`;

export const REOPEN_TUITION_CASH_CLOSE = `
  mutation ReopenTuitionCashClose($id: ID!, $reason: String!) {
    reopenTuitionCashClose(id: $id, reason: $reason) { success message }
  }
`;
