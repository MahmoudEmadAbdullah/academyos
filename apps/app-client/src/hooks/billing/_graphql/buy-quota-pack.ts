const BUY_QUOTA_PACK = `
  mutation BuyQuotaPack($pack: String!) {
    buyQuotaPack(pack: $pack) { success message entitlement added extra balanceMinor }
  }
`;

export default BUY_QUOTA_PACK;
