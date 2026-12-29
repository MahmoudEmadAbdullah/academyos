import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ENTITLEMENT_GROUPS, LocalizedLabel, isEntitlementKey } from 'src/shared/constants';
import { EntitlementText, EntitlementTextDocument } from '../schemas/entitlement-text.schema';
import { FindEntitlementCatalogService } from './find-entitlement-catalog.service';
import { EntitlementTextScope } from '@academyos/enums';

@Injectable()
export class UpdateEntitlementTextService {
  constructor(
    @InjectModel(EntitlementText.name) private readonly model: Model<EntitlementTextDocument>,
    private readonly findEntitlementCatalogService: FindEntitlementCatalogService,
  ) {}

  async execute(scope: EntitlementTextScope, key: string, label: LocalizedLabel): Promise<EntitlementTextDocument> {
    const known = scope === EntitlementTextScope.GROUP ? key in ENTITLEMENT_GROUPS : isEntitlementKey(key);
    if (!known) throw new BadRequestException('المفتاح غير معروف');

    const ar = label.ar?.trim();
    const en = label.en?.trim();
    if (!ar || !en) throw new BadRequestException('النص مطلوب بالعربية والإنجليزية');

    const row = await this.model.findOneAndUpdate(
      { scope, key },
      { $set: { label: { ar, en } } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    this.findEntitlementCatalogService.invalidate();
    return row;
  }
}
