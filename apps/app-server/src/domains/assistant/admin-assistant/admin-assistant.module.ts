import { Module } from '@nestjs/common';
import { AssistantModule } from '../assistant/assistant.module';
import {
  DeleteAtlasConversationService,
  FindAtlasConversationService,
  FindAtlasConversationsPageService,
  GetAtlasOverviewService,
  ManageAtlasBansService,
} from './services';

const services = [
  GetAtlasOverviewService,
  FindAtlasConversationsPageService,
  FindAtlasConversationService,
  DeleteAtlasConversationService,
  ManageAtlasBansService,
];

@Module({
  imports: [AssistantModule],
  providers: [...services],
  exports: [...services],
})
export class AdminAssistantModule {}
