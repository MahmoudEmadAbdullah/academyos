import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { FindThemeByIdService } from '../../themes/services';
import { ThemeReview, ThemeReviewDocument } from '../schemas/theme-review.schema';
import { normalizeRating, normalizeReviewComment } from '../utils/theme-review.util';
import { RecomputeThemeRatingService } from './recompute-theme-rating.service';

export interface SaveThemeReviewInput {
  themeId: string;
  platformId: string;
  userId: string;
  rating: number;
  comment?: string | null;
}

const DUPLICATE_KEY = 11000;

@Injectable()
export class SaveThemeReviewService {
  constructor(
    @InjectModel(ThemeReview.name) private readonly model: Model<ThemeReviewDocument>,
    @InjectModel(PlatformTheme.name) private readonly platformThemeModel: Model<PlatformThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly recomputeThemeRatingService: RecomputeThemeRatingService,
  ) {}

  async hasInstalled(themeId: string, platformId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(themeId) || !Types.ObjectId.isValid(platformId)) return false;
    const found = await this.platformThemeModel.exists({
      theme: new Types.ObjectId(themeId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
      adminPreview: { $ne: true },
    });
    return Boolean(found);
  }

  async execute(input: SaveThemeReviewInput): Promise<ThemeReviewDocument> {
    const rating = normalizeRating(input.rating);
    if (rating === null) throw new BadRequestException('التقييم من نجمة إلى خمس نجوم');

    const theme = await this.findThemeByIdService.execute(input.themeId);
    if (!(await this.hasInstalled(String(theme._id), input.platformId))) {
      throw new ForbiddenException('يمكنك تقييم القالب بعد تثبيته على منصّتك');
    }

    const filter = { theme: theme._id, platform: new Types.ObjectId(input.platformId), deleted: false };
    const update = { $set: { rating, comment: normalizeReviewComment(input.comment), user: new Types.ObjectId(input.userId) } };
    const write = () => this.model.findOneAndUpdate(filter, update, { new: true, upsert: true, setDefaultsOnInsert: true });

    let review: ThemeReviewDocument | null;
    try {
      review = await write();
    } catch (error) {
      if ((error as { code?: number }).code !== DUPLICATE_KEY) throw error;
      review = await write();
    }

    await this.recomputeThemeRatingService.execute(theme._id as Types.ObjectId);
    return review!;
  }
}
