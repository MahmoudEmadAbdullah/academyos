const MOVE_GROUP_MEMBERS = `
  mutation MoveGroupMembers($students: [ID!]!, $from: ID!, $to: ID!) {
    moveGroupMembers(students: $students, from: $from, to: $to) { success message affected }
  }
`

export default MOVE_GROUP_MEMBERS;
