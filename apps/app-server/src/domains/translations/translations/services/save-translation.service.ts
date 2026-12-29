import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TRANSLATION_VALUE_MAX, isSupportedLocale } from 'src/shared/constants';
import { Translation, TranslationDocument, TranslationField } from '../schemas/translation.schema';
import { digestOf } from '../translation.util';
import { TranslationResourceType, TranslationSource } from '@academyos/enums';

export interface SaveTranslationField {
  path: string;
  value: string;
  source: string;
}

export interface SaveTranslationInput {
  platform: string;
  locale: string;
  type: TranslationResourceType;
  key: string;
  fields: SaveTranslationField[];
  origin: TranslationSource;
  keepHuman?: boolean;
}

@Injectable()
export class SaveTranslationService {
  constructor(@InjectModel(Translation.name) private readonly model: Model<TranslationDocument>) {}

  async execute(input: SaveTranslationInput): Promise<number> {
    if (!isSupportedLocale(input.locale)) throw new BadRequestException('اللغة غير مدعومة');

    const filter = { platform: new Types.ObjectId(input.platform), locale: input.locale, key: input.key };
    const current = await this.model.findOne(filter, { fields: 1 }).lean();
    const fields = new Map<string, TranslationField>((current?.fields ?? []).map((field) => [field.path, field]));

    let changed = 0;
    for (const item of input.fields) {
      const value = item.value.trim();
      if (value.length > TRANSLATION_VALUE_MAX) throw new BadRequestException('النص المترجم أطول من المسموح');
      const existing = fields.get(item.path);
      if (input.keepHuman && existing?.source === TranslationSource.HUMAN) continue;

      if (!value) {
        if (fields.delete(item.path)) changed++;
        continue;
      }
      fields.set(item.path, { path: item.path, value, digest: digestOf(item.source), source: input.origin });
      changed++;
    }
    if (!changed) return 0;

    if (!fields.size) {
      await this.model.deleteOne(filter);
      return changed;
    }
    await this.model.updateOne(
      filter,
      { $set: { type: input.type, fields: [...fields.values()] } },
      { upsert: true },
    );
    return changed;
  }
}
