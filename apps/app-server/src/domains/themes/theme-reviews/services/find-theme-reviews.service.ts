import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemeReview, ThemeReviewDocument } from '../schemas/theme-review.schema';

export interface ThemeReviewRow {
  _id: string;
  theme: string;
  platform: string;
  user: string;
  rating: number;
  comment: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ThemeReviewsPage {
  data: ThemeReviewRow[];
  pagination: { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

const MAX_LIMIT = 50;

const toRow = (row: { _id: unknown; theme: unknown; platform: unknown; user: unknown; rating: number; comment?: string; createdAt?: Date; updatedAt?: Date }): ThemeReviewRow => ({
  _id: String(row._id),
  theme: String(row.theme),
  platform: String(row.platform),
  user: String(row.user),
  rating: row.rating,
  comment: row.comment ?? '',
  createdAt: row.createdAt ?? null,
  updatedAt: row.updatedAt ?? null,
});

@Injectable()
export class FindThemeReviewsService {
  constructor(@InjectModel(ThemeReview.name) private readonly model: Model<ThemeReviewDocument>) {}

  async execute(input: { themeId: string; page?: number; limit?: number }): Promise<ThemeReviewsPage> {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 10)));
    const empty = { data: [], pagination: { page, limit, totalItems: 0, totalPages: 1, hasNext: false, hasPrev: false } };
    if (!Types.ObjectId.isValid(input.themeId)) return empty;

    const filter = { theme: new Types.ObjectId(input.themeId), deleted: false };
    const [rows, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filter),
    ]);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return { data: rows.map(toRow), pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
  }

  async ofPlatform(themeId: string, platformId: string): Promise<ThemeReviewRow | null> {
    if (!Types.ObjectId.isValid(themeId)) return null;
    const row = await this.model.findOne({ theme: new Types.ObjectId(themeId), platform: new Types.ObjectId(platformId), deleted: false }).lean();
    return row ? toRow(row) : null;
  }
}
