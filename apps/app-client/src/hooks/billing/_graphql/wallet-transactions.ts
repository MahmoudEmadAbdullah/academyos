const WALLET_TRANSACTIONS = `
  query WalletTransactions($page: Int, $limit: Int) {
    walletTransactions(page: $page, limit: $limit) {
      success message total
      transactions { _id direction reason amountMinor balanceAfterMinor note createdAt }
    }
  }
`;

export default WALLET_TRANSACTIONS;
