import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformTheme,
  PlatformThemeDocument,
} from '../../platform-themes/schemas/platform-theme.schema';
import { FindActivePlatformThemeService } from '../../platform-themes/services';
import { FindThemeVersionByIdService } from '../../themes/services';
import { currentEditorTheme } from 'src/gateways/shared/context/editor-scope';
import { EditableContext } from '../dto/editor.dto';

@Injectable()
export class FindEditableThemeService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly findActivePlatformThemeService: FindActivePlatformThemeService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
  ) {}

  async execute(platformId: string, platformThemeId?: string | null): Promise<EditableContext> {
    const target = platformThemeId ?? currentEditorTheme();

    const platformTheme = target
      ? await this.findOwned(platformId, target)
      : await this.findActivePlatformThemeService.execute(platformId);

    if (!platformTheme) throw new NotFoundException('المنصة ليس لها قالب مفعّل');

    const version = await this.findThemeVersionByIdService.execute(
      String(platformTheme.themeVersion),
    );

    return { platformTheme, version };
  }

  private async findOwned(platformId: string, platformThemeId: string) {
    if (!Types.ObjectId.isValid(platformThemeId)) {
      throw new NotFoundException('النسخة غير موجودة');
    }

    const platformTheme = await this.model.findOne({
      _id: new Types.ObjectId(platformThemeId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!platformTheme) throw new NotFoundException('النسخة غير موجودة');

    return platformTheme;
  }
}
