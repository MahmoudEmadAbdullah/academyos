import { UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { PreviewTokenService } from 'src/domains/themes/render/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPreviewLinkResponse } from '../models/editor.model';
import { PlatformAction } from '@academyos/enums';

const PREVIEW_TTL_SEC = 30 * 60;

@Resolver()
export class PreviewLinkQuery {
  private readonly urlTemplate: string;

  constructor(
    config: ConfigService,
    private readonly previewTokenService: PreviewTokenService,
  ) {
    const mainDomain = config.get<string>('mainPlatformDomain') ?? 'academyos.example';
    this.urlTemplate =
      config.get<string>('platformUrlTemplate') || `https://{subdomain}.${mainDomain}`;
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiPreviewLinkResponse, {
    name: 'themePreviewLink',
    description: 'رابط معاينة المسوّدة — يتحط في iframe المحرّر',
  })
  themePreviewLink(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('path', { nullable: true, defaultValue: '/' }) path: string,
    @Args('platformTheme', {
      type: () => ID,
      nullable: true,
      description: 'نسخة معيّنة من المكتبة — الافتراضي المنشورة',
    })
    platformTheme?: string,
  ): ApiPreviewLinkResponse {
    const token = this.previewTokenService.issue(String(platform._id), platformTheme);

    const origin = this.urlTemplate.replace('{subdomain}', platform.subdomain);
    const url = `${origin}${path}?preview=${token}`;

    return {
      success: true,
      message: 'رابط المعاينة صالح لمدة 30 دقيقة',
      url,
      token,
      expiresInSec: PREVIEW_TTL_SEC,
    };
  }
}
