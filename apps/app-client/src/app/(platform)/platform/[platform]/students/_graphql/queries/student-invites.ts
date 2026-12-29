const STUDENT_INVITES = `
  query StudentInvites {
    studentInvites {
      success
      message
      invites { _id email group { _id name color } createdAt }
    }
  }
`

export default STUDENT_INVITES;
