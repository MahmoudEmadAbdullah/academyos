import { OFFER_FIELDS } from "../offer-fields";

const PLATFORM_OFFERS = `
  query PlatformOffers {
    platformOffers { success message currency offers { ${OFFER_FIELDS} } }
  }
`

export default PLATFORM_OFFERS;
