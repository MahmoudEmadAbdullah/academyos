import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Translation, TranslationDocument, TranslationField } from '../schemas/translation.schema';

export type TranslationIndex = Map<string, Map<string, TranslationField>>;

@Injectable()
export class FindTranslationsService {
  constructor(@InjectModel(Translation.name) private readonly model: Model<TranslationDocument>) {}

  async execute(platformId: string, locale: string, keys: string[]): Promise<TranslationIndex> {
    const index: TranslationIndex = new Map();
    const wanted = [...new Set(keys)];
    if (!wanted.length) return index;

    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), locale, key: { $in: wanted } }, { key: 1, fields: 1 })
      .lean();
    for (const row of rows) index.set(row.key, new Map(row.fields.map((field) => [field.path, field])));
    return index;
  }
}
