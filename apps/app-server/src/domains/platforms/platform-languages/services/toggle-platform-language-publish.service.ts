import { BadRequestException, Injectable } from '@nestjs/common';
import { PlatformLanguageDocument } from '../schemas/platform-language.schema';
import { FindPlatformLanguageByIdService } from './find-platform-language-by-id.service';

@Injectable()
export class TogglePlatformLanguagePublishService {
  constructor(private readonly findPlatformLanguageByIdService: FindPlatformLanguageByIdService) {}

  async execute(id: string, platformId: string, published: boolean): Promise<PlatformLanguageDocument> {
    const row = await this.findPlatformLanguageByIdService.execute(id, platformId);
    if (row.isDefault && !published) throw new BadRequestException('لا يمكن إلغاء نشر اللغة الافتراضية');

    row.published = published;
    return row.save();
  }
}
