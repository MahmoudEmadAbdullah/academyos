import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminScopeGroupModel } from './admin-scope-group.model';

@ObjectType('AdminScopesResponse')
export class AdminScopesResponse extends BaseResponse {
  @Field(() => [AdminScopeGroupModel]) data: AdminScopeGroupModel[];
}
