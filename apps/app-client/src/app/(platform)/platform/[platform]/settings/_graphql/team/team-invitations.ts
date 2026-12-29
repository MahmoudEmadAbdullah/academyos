const TEAM_INVITATIONS = `
  query TeamInvitations {
    teamInvitations {
      success message
      invitations { _id channel identifier roleId roleTitle invitedBy status expiresAt createdAt kind instructor }
    }
  }
`

export default TEAM_INVITATIONS;
