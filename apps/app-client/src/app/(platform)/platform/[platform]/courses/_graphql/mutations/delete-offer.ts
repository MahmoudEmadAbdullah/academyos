const DELETE_OFFER = `
  mutation DeleteOffer($offer: ID!) {
    deleteOffer(offer: $offer) { success message }
  }
`

export default DELETE_OFFER;
