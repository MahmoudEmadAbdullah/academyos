import { COUPON_FIELDS } from "../coupon-fields";

const SAVE_COUPON = `
  mutation SaveCoupon($input: ApiSaveCouponInput!) {
    saveCoupon(input: $input) { success message coupon { ${COUPON_FIELDS} } }
  }
`

export default SAVE_COUPON;
