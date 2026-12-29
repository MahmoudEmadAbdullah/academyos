import { BadRequestException, Injectable } from '@nestjs/common';
import { ThemeDocument } from '../schemas/theme.schema';
import { FindThemeByIdService } from './find-theme-by-id.service';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class ArchiveThemeService {
  constructor(private readonly findThemeByIdService: FindThemeByIdService) {}

  async execute(themeId: string): Promise<ThemeDocument> {
    const theme = await this.findThemeByIdService.execute(themeId);

    if (theme.isDefault) {
      throw new BadRequestException('حدّد قالبًا افتراضيًا آخر قبل أرشفة هذا');
    }
    if (theme.status === ThemeStatus.ARCHIVED) {
      throw new BadRequestException('القالب مؤرشف بالفعل');
    }

    theme.status = ThemeStatus.ARCHIVED;
    await theme.save();
    return theme;
  }
}
