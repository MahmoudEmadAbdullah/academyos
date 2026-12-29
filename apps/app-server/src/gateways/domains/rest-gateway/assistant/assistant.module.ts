import { Module } from '@nestjs/common';
import { AssistantDomainModule } from 'src/domains/assistant/assistant.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { RestAssistantStreamController } from './controllers/assistant-stream.controller';
import { RestPlatformMemberGuard } from './guards/rest-platform-member.guard';

@Module({
  imports: [AssistantDomainModule, GatewaySharedModule],
  controllers: [RestAssistantStreamController],
  providers: [RestPlatformMemberGuard],
})
export class RestAssistantDomainModule {}
