const ADJUST_WALLET = `
  mutation AdjustWallet($input: AdminAdjustWalletInput!) {
    adjustWallet(input: $input) { success message balanceMinor }
  }
`;

export default ADJUST_WALLET;
