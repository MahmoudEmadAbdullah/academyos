const MY_INVITATIONS = `
  query MyInvitations {
    myInvitations {
      success message
      invitations {
        _id platformName platformSubdomain platformLogo roleTitle actions invitedBy channel maskedIdentifier status expiresAt
      }
    }
  }
`

export default MY_INVITATIONS;
