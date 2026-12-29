import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemeReview, ThemeReviewDocument } from '../../theme-reviews/schemas/theme-review.schema';
import { RecomputeThemeRatingService } from '../../theme-reviews/services';

@Injectable()
export class RemoveThemeReviewService {
  constructor(
    @InjectModel(ThemeReview.name) private readonly model: Model<ThemeReviewDocument>,
    private readonly recomputeThemeRatingService: RecomputeThemeRatingService,
  ) {}

  async execute(reviewId: string): Promise<void> {
    if (!Types.ObjectId.isValid(reviewId)) throw new NotFoundException('التقييم غير موجود');
    const review = await this.model.findOneAndUpdate({ _id: new Types.ObjectId(reviewId), deleted: false }, { $set: { deleted: true } });
    if (!review) throw new NotFoundException('التقييم غير موجود');
    await this.recomputeThemeRatingService.execute(review.theme);
  }
}
