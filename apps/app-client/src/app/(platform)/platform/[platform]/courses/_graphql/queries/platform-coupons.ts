import { COUPON_FIELDS } from "../coupon-fields";

const PLATFORM_COUPONS = `
  query PlatformCoupons {
    platformCoupons { success message currency coupons { ${COUPON_FIELDS} } }
  }
`

export default PLATFORM_COUPONS;
