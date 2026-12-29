import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { APP_CATEGORY_ACCESS } from 'src/shared/constants';
import { FindPlatformAppsService } from 'src/domains/apps/catalog/services';
import type { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { CurrentPlatformAccess } from 'src/gateways/shared/decorators/current-platform.decorator';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiPlatformApp, ApiPlatformAppsResponse } from './apps.models';
import { AppCategory } from '@academyos/enums';

@Resolver()
export class AppsResolver {
  constructor(private readonly findPlatformAppsService: FindPlatformAppsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(...Object.values(AppCategory).map((category) => APP_CATEGORY_ACCESS[category].read))
  @Query(() => ApiPlatformAppsResponse, { name: 'platformApps', description: 'كل التطبيقات بحالتها للمنصّة — بقيد صلاحيات العضو' })
  async platformApps(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformAppsResponse> {
    const apps = await this.findPlatformAppsService.execute(String(platform._id), access);
    return {
      success: true,
      message: 'تم جلب التطبيقات',
      apps: apps.map(
        (app): ApiPlatformApp => ({
          id: app.id,
          category: app.category,
          state: app.state,
          editable: app.editable,
          isNew: app.isNew,
          installationIds: app.installationIds,
          payment: app.payment
            ? {
                key: app.payment.key,
                kind: app.payment.kind,
                name: app.payment.name,
                tagline: app.payment.tagline,
                description: app.payment.description,
                markets: app.payment.markets,
                currencies: app.payment.currencies ?? null,
                brandColor: app.payment.brand.color,
                brandMark: app.payment.brand.mark,
                logo: app.payment.logo,
                singleton: app.payment.singleton,
              }
            : null,
          meeting: app.meeting,
          whatsapp: app.whatsapp,
        }),
      ),
    };
  }
}
