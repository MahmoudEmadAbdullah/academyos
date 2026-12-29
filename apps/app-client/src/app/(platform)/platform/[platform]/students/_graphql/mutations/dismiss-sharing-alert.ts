const DISMISS_SHARING_ALERT = `
  mutation DismissSharingAlert($id: ID!) {
    dismissSharingAlert(id: $id) { success message }
  }
`;

export default DISMISS_SHARING_ALERT;
