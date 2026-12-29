const ASSISTANT_CONVERSATION_MESSAGES = `
  query AssistantConversationMessages($conversation: ID!, $limit: Int) {
    assistantConversationMessages(conversation: $conversation, limit: $limit) {
      success
      message
      messages { _id role content status createdAt }
      activeRun { runId lastSeq }
    }
  }
`

export default ASSISTANT_CONVERSATION_MESSAGES;
