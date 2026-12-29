const MY_WALLET = `
  query MyWallet {
    myWallet { success message wallet { balanceMinor currency } }
  }
`;

export default MY_WALLET;
