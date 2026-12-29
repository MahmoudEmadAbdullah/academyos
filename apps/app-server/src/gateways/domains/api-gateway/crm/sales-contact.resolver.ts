import { UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Mutation, Resolver } from '@nestjs/graphql';
import { IsIn } from 'class-validator';
import { Types } from 'mongoose';
import { CaptureContactService } from 'src/domains/crm/crm/services';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CRM_SALES_REQUEST_TOPICS, type CrmSalesRequestTopic } from 'src/shared/constants';

@InputType('ApiRequestSalesContactInput')
export class ApiRequestSalesContactInput {
  @Field(() => String, { description: CRM_SALES_REQUEST_TOPICS.join(' · ') })
  @IsIn([...CRM_SALES_REQUEST_TOPICS])
  topic: string;
}

@Resolver()
export class SalesContactResolver {
  constructor(private readonly captureContactService: CaptureContactService) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => BaseResponse, { name: 'requestSalesContact', description: 'طلب تواصل من فريق المبيعات — مرّة كل ٢٤ ساعة' })
  async requestSalesContact(@CurrentUser('_id') userId: string, @Args('input') input: ApiRequestSalesContactInput): Promise<BaseResponse> {
    await this.captureContactService.fromSalesRequest(new Types.ObjectId(String(userId)), input.topic as CrmSalesRequestTopic);
    return { success: true, message: 'تم استلام طلبك، وسيتواصل معك فريق المبيعات خلال ساعات العمل' };
  }
}
