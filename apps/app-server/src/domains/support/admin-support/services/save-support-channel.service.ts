import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SUPPORT_CHANNEL_LABEL_MAX, SUPPORT_CHANNEL_VALUE_MAX, SUPPORT_CHANNELS_MAX } from 'src/shared/constants';
import { SupportChannel, SupportChannelDocument } from '../../support/schemas/support-channel.schema';
import { normalizeChannelValue } from '../../support/utils/support-channel.util';
import { SupportChannelKind } from '@academyos/constants';

export interface SaveSupportChannelInput {
  id?: string | null;
  kind: SupportChannelKind;
  label?: { ar: string; en: string } | null;
  value: string;
  valueEn?: string | null;
  order?: number | null;
  active?: boolean | null;
}

@Injectable()
export class SaveSupportChannelService {
  constructor(@InjectModel(SupportChannel.name) private readonly model: Model<SupportChannelDocument>) {}

  async execute(input: SaveSupportChannelInput): Promise<SupportChannelDocument> {
    const normalized = normalizeChannelValue(input.kind, input.value);
    if (!normalized.ok) throw new BadRequestException(normalized.error);

    const ar = input.label?.ar?.trim() ?? '';
    const en = input.label?.en?.trim() ?? '';
    if (Boolean(ar) !== Boolean(en)) throw new BadRequestException('يُرجى كتابة العنوان بالعربية والإنجليزية معًا أو تركهما فارغين');
    if (ar.length > SUPPORT_CHANNEL_LABEL_MAX || en.length > SUPPORT_CHANNEL_LABEL_MAX) throw new BadRequestException('العنوان أطول من المسموح');

    const valueEn = input.kind === 'address' ? input.valueEn?.trim().slice(0, SUPPORT_CHANNEL_VALUE_MAX) || null : null;
    const fields = {
      kind: input.kind,
      label: ar ? { ar, en } : null,
      value: normalized.value,
      valueEn,
      ...(input.order != null ? { order: input.order } : {}),
      ...(input.active != null ? { active: input.active } : {}),
    };

    if (input.id) {
      const row = Types.ObjectId.isValid(input.id) ? await this.model.findById(input.id) : null;
      if (!row) throw new NotFoundException('وسيلة التواصل غير موجودة');
      row.set(fields);
      return row.save();
    }

    if ((await this.model.countDocuments()) >= SUPPORT_CHANNELS_MAX) {
      throw new BadRequestException(`الحدّ الأقصى ${SUPPORT_CHANNELS_MAX} وسيلة تواصل`);
    }
    return this.model.create(fields);
  }
}
