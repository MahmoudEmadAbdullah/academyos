import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Theme, ThemeDocument } from '../../themes/schemas/theme.schema';
import { ThemeReview, ThemeReviewDocument } from '../schemas/theme-review.schema';
import { RatingSummary, summarizeRatings } from '../utils/theme-review.util';

@Injectable()
export class RecomputeThemeRatingService {
  constructor(
    @InjectModel(ThemeReview.name) private readonly model: Model<ThemeReviewDocument>,
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
  ) {}

  async summary(themeId: string | Types.ObjectId): Promise<RatingSummary> {
    const rows = await this.model.aggregate<{ _id: number; count: number }>([
      { $match: { theme: new Types.ObjectId(String(themeId)), deleted: false } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    return summarizeRatings(rows);
  }

  async execute(themeId: string | Types.ObjectId): Promise<RatingSummary> {
    const summary = await this.summary(themeId);
    await this.themeModel.updateOne({ _id: themeId }, { $set: { ratingAverage: summary.average, ratingCount: summary.count } });
    return summary;
  }
}
