import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LegalPage, LegalPageDocument } from '../schemas/legal-page.schema';
import { LegalPageKey } from '@academyos/constants';

@Injectable()
export class FindLegalPageService {
  constructor(@InjectModel(LegalPage.name) private readonly model: Model<LegalPageDocument>) {}

  async execute(key: LegalPageKey): Promise<LegalPageDocument> {
    const page = await this.model.findOne({ key });
    if (!page) throw new NotFoundException('الصفحة غير موجودة');
    return page;
  }
}
