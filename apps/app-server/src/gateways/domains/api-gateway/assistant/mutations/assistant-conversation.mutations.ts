import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  AtlasRunService,
  DeleteConversationService,
  RunAssistantService,
} from 'src/domains/assistant/assistant/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BillingExempt, CurrentPlatform, CurrentUser } from 'src/gateways/shared/decorators';
import { ApiAssistantActionResponse, ApiStopAssistantRunResponse } from '../models/assistant.model';
import { AtlasRunErrorCode } from '@academyos/enums';

@Resolver()
export class AssistantConversationMutations {
  constructor(
    private readonly deleteConversationService: DeleteConversationService,
    private readonly runAssistantService: RunAssistantService,
    private readonly atlasRunService: AtlasRunService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @BillingExempt()
  @Mutation(() => ApiStopAssistantRunResponse, { name: 'stopAssistantRun' })
  async stopAssistantRun(
    @Args('runId', { type: () => String }) runId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStopAssistantRunResponse> {
    const stopped = await this.atlasRunService.stop(runId, { platformId: String(platform._id), userId });
    if (stopped === null) throw new NotFoundException({ code: AtlasRunErrorCode.NOT_FOUND, message: 'لم يعد هذا الردّ متاحًا.' });
    return { success: true, message: stopped ? 'جارٍ إيقاف الردّ' : 'اكتمل الردّ بالفعل', stopped };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Mutation(() => ApiAssistantActionResponse, {
    name: 'deleteAssistantConversation',
  })
  async deleteAssistantConversation(
    @Args('conversation', { type: () => ID }) conversationId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAssistantActionResponse> {
    await this.deleteConversationService.execute(
      conversationId,
      String(platform._id),
      userId,
    );
    return { success: true, message: 'تم حذف المحادثة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Mutation(() => ApiAssistantActionResponse, { name: 'resetAssistantSession' })
  async resetAssistantSession(
    @Args('conversation', { type: () => ID }) conversationId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAssistantActionResponse> {
    await this.runAssistantService.resetSession(
      String(platform._id),
      userId,
      conversationId,
    );
    return { success: true, message: 'تم مسح جلسة المحادثة' };
  }
}
