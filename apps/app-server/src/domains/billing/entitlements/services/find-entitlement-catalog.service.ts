import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ENTITLEMENTS, ENTITLEMENT_GROUPS, EntitlementKey, LocalizedLabel, isEntitlementKey } from 'src/shared/constants';
import { EntitlementText, EntitlementTextDocument } from '../schemas/entitlement-text.schema';
import { EntitlementTextScope } from '@academyos/enums';

export interface EntitlementCatalog {
  label(key: EntitlementKey): LocalizedLabel;
  group(key: EntitlementKey): { label: LocalizedLabel; order: number };
}

const TTL_MS = 60_000;

@Injectable()
export class FindEntitlementCatalogService {
  private cached: { at: number; catalog: EntitlementCatalog } | null = null;

  constructor(@InjectModel(EntitlementText.name) private readonly model: Model<EntitlementTextDocument>) {}

  async execute(): Promise<EntitlementCatalog> {
    if (this.cached && Date.now() - this.cached.at < TTL_MS) return this.cached.catalog;

    const rows = await this.model.find().lean();
    const labels = new Map<string, LocalizedLabel>();
    const groups = new Map<string, { label: LocalizedLabel; order: number }>();
    for (const row of rows) {
      if (row.scope === EntitlementTextScope.GROUP) groups.set(row.key, { label: row.label, order: row.order });
      else if (isEntitlementKey(row.key)) labels.set(row.key, row.label);
    }

    const catalog: EntitlementCatalog = {
      label: (key) => labels.get(key) ?? ENTITLEMENTS[key].label,
      group: (key) => {
        const group = ENTITLEMENTS[key].group;
        return groups.get(group) ?? { label: ENTITLEMENT_GROUPS[group].label, order: ENTITLEMENT_GROUPS[group].order };
      },
    };
    this.cached = { at: Date.now(), catalog };
    return catalog;
  }

  rows(): Promise<EntitlementText[]> {
    return this.model.find().sort({ scope: 1, order: 1, key: 1 }).lean();
  }

  invalidate(): void {
    this.cached = null;
  }
}
