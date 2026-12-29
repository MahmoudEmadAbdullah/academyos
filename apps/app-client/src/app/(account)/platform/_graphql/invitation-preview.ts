const INVITATION_PREVIEW = `
  query InvitationPreview($token: String!) {
    invitationPreview(token: $token) {
      success message
      invitation {
        _id platformName platformSubdomain platformLogo roleTitle actions invitedBy channel maskedIdentifier status expiresAt
      }
    }
  }
`

export default INVITATION_PREVIEW;
