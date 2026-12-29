import { BadRequestException, Injectable } from '@nestjs/common';
import { ThemeDocument } from '../../themes/schemas/theme.schema';
import { FindThemeByIdService } from '../../themes/services';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class SetThemeHiddenService {
  constructor(private readonly findThemeByIdService: FindThemeByIdService) {}

  async execute(themeId: string, hidden: boolean): Promise<ThemeDocument> {
    const theme = await this.findThemeByIdService.execute(themeId);

    if (hidden && theme.isDefault) throw new BadRequestException('حدّد قالبًا افتراضيًا آخر قبل إخفاء هذا القالب');
    if (theme.status === ThemeStatus.ARCHIVED) throw new BadRequestException('القالب مؤرشف — لا يظهر في المعرض أصلًا');

    theme.hidden = hidden;
    await theme.save();
    return theme;
  }
}
