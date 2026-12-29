import { ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType()
export class ApiTrackEventsResponse extends BaseResponse {}
