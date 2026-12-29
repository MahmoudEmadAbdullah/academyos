import { AssistantConversationDocument } from 'src/domains/assistant/assistant/schemas/assistant-conversation.schema';
import { AssistantMessageDocument } from 'src/domains/assistant/assistant/schemas/assistant-message.schema';
import {
  ApiAssistantConversation,
  ApiAssistantMessage,
} from './assistant.model';
import { AssistantMessageStatus } from '@academyos/enums';

export const toApiConversation = (
  conversation: AssistantConversationDocument,
): ApiAssistantConversation => ({
  _id: String(conversation._id),
  title: conversation.title,
  lastMessageAt: conversation.lastMessageAt,
  messageCount: conversation.messageCount,
});

export const toApiMessage = (
  message: AssistantMessageDocument,
): ApiAssistantMessage => ({
  _id: String(message._id),
  role: message.role,
  content: message.content ?? '',
  status: message.status ?? AssistantMessageStatus.COMPLETE,
  createdAt: message.createdAt ?? new Date(),
});
