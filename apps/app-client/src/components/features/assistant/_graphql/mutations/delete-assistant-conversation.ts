const DELETE_ASSISTANT_CONVERSATION = `
  mutation DeleteAssistantConversation($conversation: ID!) {
    deleteAssistantConversation(conversation: $conversation) { success message }
  }
`

export default DELETE_ASSISTANT_CONVERSATION;
