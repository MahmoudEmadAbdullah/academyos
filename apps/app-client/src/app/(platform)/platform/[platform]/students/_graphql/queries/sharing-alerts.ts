const SHARING_ALERTS = `
  query SharingAlerts($includeDismissed: Boolean, $page: Int) {
    sharingAlerts(includeDismissed: $includeDismissed, page: $page) {
      success
      message
      open
      total
      page
      pages
      alerts {
        _id
        day
        reasons
        cities
        devices
        student { _id name phone status }
        dismissedAt
        updatedAt
      }
    }
  }
`;

export default SHARING_ALERTS;
