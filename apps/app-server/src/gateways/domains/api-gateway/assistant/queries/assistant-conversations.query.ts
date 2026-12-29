import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';
import {
  AtlasRunService,
  FindConversationMessagesService,
  FindConversationsService,
} from 'src/domains/assistant/assistant/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser } from 'src/gateways/shared/decorators';
import { toApiConversation, toApiMessage } from '../models/assistant.mapper';
import {
  ApiAssistantConversationsResponse,
  ApiAssistantMessagesResponse,
} from '../models/assistant.model';

@Resolver()
export class AssistantConversationsQuery {
  constructor(
    private readonly findConversationsService: FindConversationsService,
    private readonly findConversationMessagesService: FindConversationMessagesService,
    private readonly atlasRunService: AtlasRunService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Query(() => ApiAssistantConversationsResponse, {
    name: 'assistantConversations',
  })
  async assistantConversations(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @Args('page', { type: () => Int, nullable: true }) page?: number,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<ApiAssistantConversationsResponse> {
    const result = await this.findConversationsService.execute({
      platformId: String(platform._id),
      userId,
      page: page ?? undefined,
      limit: limit ?? undefined,
    });
    return {
      success: true,
      message: 'تم جلب المحادثات',
      conversations: result.items.map(toApiConversation),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Query(() => ApiAssistantMessagesResponse, {
    name: 'assistantConversationMessages',
  })
  async assistantConversationMessages(
    @Args('conversation', { type: () => ID }) conversationId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @Args('page', { type: () => Int, nullable: true }) page?: number,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<ApiAssistantMessagesResponse> {
    const owner = { platformId: String(platform._id), userId };
    const result = await this.findConversationMessagesService.execute({
      conversationId,
      ...owner,
      page: page ?? undefined,
      limit: limit ?? undefined,
    });
    return {
      success: true,
      message: 'تم جلب الرسائل',
      conversation: toApiConversation(result.conversation),
      messages: result.items.map(toApiMessage),
      activeRun: await this.atlasRunService.activeFor(String(result.conversation._id), owner),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
