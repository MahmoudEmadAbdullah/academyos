const TRANSFER_METHODS = `
  query TransferMethods {
    transferMethods {
      success message
      methods { _id kind number holderName label { ar en } instructions { ar en } }
    }
  }
`;

export default TRANSFER_METHODS;
