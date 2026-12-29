const SET_PAPER_AI_READING = `
  mutation SetPaperAiReading($input: ApiSetPaperAiReadingInput!) {
    setPaperAiReading(input: $input) {
      success
      message
      id
    }
  }
`

export default SET_PAPER_AI_READING;
