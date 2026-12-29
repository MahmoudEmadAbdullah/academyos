import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { cairoRangeFilter } from 'src/shared/utils/cairo-day.util';
import { ImpersonationGrant, ImpersonationGrantDocument } from '../schemas/impersonation-grant.schema';

export type ImpersonationState = 'pending' | 'unused' | 'active' | 'ended';

export interface FindImpersonationGrantsInput {
  search?: string | null;
  from?: string | null;
  to?: string | null;
  page?: number;
  limit?: number;
}

interface Party {
  _id: unknown;
  fullname?: string;
  email?: string | null;
  phone?: string | null;
}

const MAX_LIMIT = 100;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function impersonationState(
  grant: { redeemedAt: Date | null; expiresAt: Date },
  session: { revokedAt?: Date | null; absoluteExpiresAt?: Date | null } | null,
  now: Date,
): { state: ImpersonationState; endedAt: Date | null } {
  if (!grant.redeemedAt) return { state: grant.expiresAt > now ? 'pending' : 'unused', endedAt: null };
  if (!session) return { state: 'ended', endedAt: null };
  if (session.revokedAt) return { state: 'ended', endedAt: session.revokedAt };
  if (session.absoluteExpiresAt && session.absoluteExpiresAt <= now) return { state: 'ended', endedAt: session.absoluteExpiresAt };
  return { state: 'active', endedAt: null };
}

@Injectable()
export class FindImpersonationGrantsService {
  constructor(@InjectModel(ImpersonationGrant.name) private readonly model: Model<ImpersonationGrantDocument>) {}

  async execute(input: FindImpersonationGrantsInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));

    const filter: FilterQuery<ImpersonationGrantDocument> = {};
    const created = cairoRangeFilter(input.from, input.to);
    if (created) filter.createdAt = created;

    const search = input.search?.trim().slice(0, 80);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ subdomain: pattern }, { reason: pattern }];
    }

    const [rows, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .select('-codeHash')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<{ admin: Party | null }>({ path: 'admin', select: 'fullname email phone' })
        .populate<{ owner: Party | null }>({ path: 'owner', select: 'fullname email phone' })
        .populate<{ session: { revokedAt?: Date | null; absoluteExpiresAt?: Date | null } | null }>({
          path: 'session',
          select: 'revokedAt absoluteExpiresAt',
        })
        .lean(),
      this.model.countDocuments(filter),
    ]);

    const now = new Date();
    const party = (value: Party | null) =>
      value ? { _id: String(value._id), fullname: value.fullname ?? '', email: value.email ?? null, phone: value.phone ?? null } : null;

    const data = rows.map((row) => ({
      _id: String(row._id),
      admin: party(row.admin),
      owner: party(row.owner),
      subdomain: row.subdomain,
      reason: row.reason,
      ip: row.ip ?? null,
      requestedAt: row.createdAt ?? null,
      startedAt: row.redeemedAt ?? null,
      ...impersonationState(row, row.session, now),
    }));

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return { data, pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
  }
}
