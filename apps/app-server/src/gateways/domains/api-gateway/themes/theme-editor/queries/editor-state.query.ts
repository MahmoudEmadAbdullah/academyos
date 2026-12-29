import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { GetEditorStateService } from 'src/domains/themes/theme-editor/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiEditorStateResponse } from '../models/editor.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class EditorStateQuery {
  constructor(private readonly getEditorStateService: GetEditorStateService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiEditorStateResponse, {
    name: 'themeEditor',
    description: 'كل اللي المحرّر محتاجه: القالب والكتالوج والصفحات وحالة المسوّدة',
  })
  async themeEditor(@CurrentPlatform() platform: PlatformDocument): Promise<ApiEditorStateResponse> {
    const editor = await this.getEditorStateService.execute(String(platform._id));
    return { success: true, message: 'تم جلب حالة المحرّر', editor: editor as never };
  }
}
