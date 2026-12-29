import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PlatformDomain, PlatformDomainDocument } from '../../platform-domains/schemas/platform-domain.schema';
import { ADMIN_DOMAIN_FILTERS } from '@academyos/constants';

export type AdminDomainFilter = (typeof ADMIN_DOMAIN_FILTERS)[number];

const FILTER_QUERY: Record<AdminDomainFilter, FilterQuery<PlatformDomainDocument>> = {
  verified: { verified: true },
  unverified: { verified: { $ne: true } },
  enabled: { enabled: true },
  disabled: { enabled: { $ne: true } },
  ssl: { ssl: true },
  noSsl: { ssl: { $ne: true } },
};

export interface FindDomainsPageInput {
  filter?: AdminDomainFilter | null;
  search?: string | null;
  page?: number;
  limit?: number;
}

const MAX_LIMIT = 100;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindDomainsPageService {
  constructor(@InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>) {}

  async execute(input: FindDomainsPageInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));

    const filter: FilterQuery<PlatformDomainDocument> = { deleted: false, ...(input.filter ? FILTER_QUERY[input.filter] : {}) };
    const search = input.search?.trim().toLowerCase().slice(0, 120);
    if (search) filter.domain = new RegExp(escapeRegex(search), 'i');

    const count = (extra: FilterQuery<PlatformDomainDocument>) => this.model.countDocuments({ deleted: false, ...extra });

    const [rows, totalItems, all, verified, enabled, ssl, primary] = await Promise.all([
      this.model
        .find(filter)
        .select('-verificationCode')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<{ platform: { _id: Types.ObjectId; name?: string; subdomain?: string } | null }>({ path: 'platform', select: 'name subdomain' })
        .exec(),
      this.model.countDocuments(filter),
      count({}),
      count({ verified: true }),
      count({ enabled: true }),
      count({ ssl: true }),
      count({ primary: true }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      data: rows,
      counts: { all, verified, unverified: all - verified, enabled, ssl, primary },
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async platformOf(domainId: string): Promise<string> {
    const row = Types.ObjectId.isValid(domainId) ? await this.model.findOne({ _id: domainId, deleted: false }).select('platform') : null;
    if (!row) throw new NotFoundException('النطاق غير موجود');
    return String(row.platform);
  }
}
