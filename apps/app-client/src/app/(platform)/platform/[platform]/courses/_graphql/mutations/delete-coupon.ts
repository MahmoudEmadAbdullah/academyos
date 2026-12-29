const DELETE_COUPON = `
  mutation DeleteCoupon($coupon: ID!) {
    deleteCoupon(coupon: $coupon) { success message }
  }
`

export default DELETE_COUPON;
