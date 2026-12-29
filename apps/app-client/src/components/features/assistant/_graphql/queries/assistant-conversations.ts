const ASSISTANT_CONVERSATIONS = `
  query AssistantConversations($page: Int, $limit: Int) {
    assistantConversations(page: $page, limit: $limit) {
      success
      message
      total
      conversations { _id title lastMessageAt messageCount }
    }
  }
`

export default ASSISTANT_CONVERSATIONS;
