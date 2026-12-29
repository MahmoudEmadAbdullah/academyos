const REPORT_COMMUNITY_CONTENT = `
  mutation ReportCommunityContent($input: ApiReportCommunityInput!) {
    reportCommunityContent(input: $input) { success }
  }
`;

export default REPORT_COMMUNITY_CONTENT;
