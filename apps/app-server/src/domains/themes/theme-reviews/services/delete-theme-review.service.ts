import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemeReview, ThemeReviewDocument } from '../schemas/theme-review.schema';
import { RecomputeThemeRatingService } from './recompute-theme-rating.service';

@Injectable()
export class DeleteThemeReviewService {
  constructor(
    @InjectModel(ThemeReview.name) private readonly model: Model<ThemeReviewDocument>,
    private readonly recomputeThemeRatingService: RecomputeThemeRatingService,
  ) {}

  async ownPlatform(themeId: string, platformId: string): Promise<void> {
    if (!Types.ObjectId.isValid(themeId)) throw new NotFoundException('التقييم غير موجود');
    const review = await this.model.findOneAndUpdate(
      { theme: new Types.ObjectId(themeId), platform: new Types.ObjectId(platformId), deleted: false },
      { $set: { deleted: true } },
    );
    if (!review) throw new NotFoundException('التقييم غير موجود');
    await this.recomputeThemeRatingService.execute(review.theme);
  }
}
