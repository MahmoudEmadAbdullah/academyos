const NUDGE_CHECKOUTS = `
  mutation NudgeCheckouts($input: ApiNudgeCheckoutsInput!) {
    nudgeCheckouts(input: $input) { success message sent noEmail recent }
  }
`

export default NUDGE_CHECKOUTS;
