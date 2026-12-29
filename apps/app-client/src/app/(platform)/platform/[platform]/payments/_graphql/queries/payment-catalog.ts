import { INSTALLATION_FIELDS } from "../payment-fields";

const PAYMENT_CATALOG = `
  query PaymentCatalog {
    paymentCatalog {
      success
      message
      secretsReady
      providers {
        key
        kind
        name
        tagline
        description
        markets
        currencies
        brandColor
        brandMark
        logo
        fields { key label type required placeholder help options { value label } ltr public }
        setupSteps
        singleton
        installations { ${INSTALLATION_FIELDS} }
      }
    }
  }
`

export default PAYMENT_CATALOG;
