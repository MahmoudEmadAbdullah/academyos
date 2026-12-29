import { OFFER_FIELDS } from "../offer-fields";

const SAVE_OFFER = `
  mutation SaveOffer($input: ApiSaveOfferInput!) {
    saveOffer(input: $input) { success message offer { ${OFFER_FIELDS} } }
  }
`

export default SAVE_OFFER;
