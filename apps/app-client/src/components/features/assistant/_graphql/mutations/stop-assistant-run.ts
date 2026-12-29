const STOP_ASSISTANT_RUN = `
  mutation StopAssistantRun($runId: String!) {
    stopAssistantRun(runId: $runId) { success message stopped }
  }
`

export default STOP_ASSISTANT_RUN;
