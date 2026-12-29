import { Module } from '@nestjs/common';
import { AssistantDomainModule } from 'src/domains/assistant/assistant.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AssistantConversationsQuery } from './queries/assistant-conversations.query';
import { AssistantConversationMutations } from './mutations/assistant-conversation.mutations';

@Module({
  imports: [AssistantDomainModule, GatewaySharedModule],
  providers: [AssistantConversationsQuery, AssistantConversationMutations],
})
export class ApiAssistantDomainModule {}
