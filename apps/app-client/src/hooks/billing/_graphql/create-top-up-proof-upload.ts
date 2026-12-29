const CREATE_TOP_UP_PROOF_UPLOAD = `
  mutation CreateTopUpProofUpload($input: ApiCreateTopUpProofUploadInput!) {
    createTopUpProofUpload(input: $input) { success message uploadUrl proofKey }
  }
`;

export default CREATE_TOP_UP_PROOF_UPLOAD;
