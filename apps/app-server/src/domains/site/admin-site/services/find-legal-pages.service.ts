import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LegalPage, LegalPageDocument } from '../../legal-pages/schemas/legal-page.schema';

@Injectable()
export class FindLegalPagesService {
  constructor(@InjectModel(LegalPage.name) private readonly model: Model<LegalPageDocument>) {}

  execute() {
    return this.model
      .find()
      .select('key title contentUpdatedAt updatedBy sections.title')
      .populate<{ updatedBy: { _id: unknown; fullname?: string } | null }>({ path: 'updatedBy', select: 'fullname' })
      .sort({ key: 1 })
      .exec();
  }
}
