import { Query, Resolver } from '@nestjs/graphql';
import { FindAllPlatformActionsService } from 'src/domains/platforms/platform-roles/services';
import { ApiPlatformActionsResponse } from '../models/platform.model';

@Resolver()
export class PlatformActionsQuery {
  constructor(private readonly findAllPlatformActionsService: FindAllPlatformActionsService) {}

  @Query(() => ApiPlatformActionsResponse, { name: 'platformActions', description: 'كتالوج صلاحيات المنصة' })
  platformActions(): ApiPlatformActionsResponse {
    return { success: true, message: 'تم جلب الصلاحيات', data: this.findAllPlatformActionsService.execute() };
  }
}
