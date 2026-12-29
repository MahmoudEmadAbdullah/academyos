const ACCEPT_STAFF_CODE = `
  mutation AcceptStaffCode($input: ApiStaffCodeInput!) {
    acceptStaffCode(input: $input) { success message platform }
  }
`

export default ACCEPT_STAFF_CODE;
