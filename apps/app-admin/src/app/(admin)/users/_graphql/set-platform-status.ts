const SET_PLATFORM_STATUS = `
  mutation SetPlatformStatus($input: AdminSetPlatformStatusInput!) {
    setPlatformStatus(input: $input) { success message platform { _id status } }
  }
`;

export default SET_PLATFORM_STATUS;
