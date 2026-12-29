import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BUNDLE_MAX_COURSES, BUNDLE_MIN_COURSES } from 'src/shared/constants';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services';
import { Offer, OfferDocument } from '../schemas/offer.schema';
import { FindPlatformOfferService } from './find-platform-offer.service';
import { OfferScope } from '@academyos/enums';

export interface SaveOfferInput {
  title: string;
  scope: OfferScope;
  course?: string | null;
  courses?: string[] | null;
  priceMinor: number;
  durationDays?: number | null;
  active?: boolean;
  earlyPriceMinor?: number | null;
  earlyEndsAt?: Date | null;
}

const MAX_DURATION_DAYS = 3650;

const MAX_EARLY_DAYS = 365;

@Injectable()
export class SaveOfferService {
  constructor(
    @InjectModel(Offer.name) private readonly model: Model<OfferDocument>,
    private readonly findPlatformOfferService: FindPlatformOfferService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
  ) {}

  async execute(platformId: string, id: string | null, input: SaveOfferInput): Promise<OfferDocument> {
    const title = input.title.trim();
    if (!title) throw new BadRequestException('اسم العرض مطلوب');

    if (!Number.isInteger(input.priceMinor) || input.priceMinor < 1) {
      throw new BadRequestException('يجب أن يكون السعر أكبر من صفر');
    }

    const duration = input.durationDays ?? null;
    if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > MAX_DURATION_DAYS)) {
      throw new BadRequestException('المدّة من يوم واحد إلى ٣٦٥٠ يومًا، أو دون تاريخ انتهاء');
    }

    const early = this.readEarly(input);

    let course: Types.ObjectId | null = null;
    if (input.scope === OfferScope.COURSE) {
      if (!input.course) throw new BadRequestException('يُرجى اختيار الكورس');
      course = (await this.findPlatformCourseService.execute(platformId, input.course))._id as Types.ObjectId;
    }

    let courses: Types.ObjectId[] = [];
    if (input.scope === OfferScope.BUNDLE) {
      const ids = [...new Set((input.courses ?? []).map(String))];
      if (ids.length < BUNDLE_MIN_COURSES) {
        throw new BadRequestException(`تحتاج الباقة إلى ${BUNDLE_MIN_COURSES} كورسات على الأقل`);
      }
      if (ids.length > BUNDLE_MAX_COURSES) {
        throw new BadRequestException(`أقصى عدد كورسات في الباقة ${BUNDLE_MAX_COURSES}`);
      }

      const found = await Promise.all(ids.map((item) => this.findPlatformCourseService.execute(platformId, item)));
      courses = [...new Map(found.map((item) => [String(item._id), item._id as Types.ObjectId])).values()];
      if (courses.length < BUNDLE_MIN_COURSES) {
        throw new BadRequestException(`تحتاج الباقة إلى ${BUNDLE_MIN_COURSES} كورسات على الأقل`);
      }
    }

    const offer = id
      ? await this.findPlatformOfferService.execute(platformId, id)
      : new this.model({ platform: new Types.ObjectId(platformId), position: await this.nextPosition(platformId) });

    offer.title = title;
    offer.scope = input.scope;
    offer.course = course;
    offer.courses = courses;
    offer.priceMinor = input.priceMinor;
    offer.durationDays = duration;
    if (early !== undefined) {
      offer.earlyPriceMinor = early?.priceMinor ?? null;
      offer.earlyEndsAt = early?.endsAt ?? null;
    }
    if (input.active !== undefined) offer.active = input.active;

    return offer.save();
  }

  private readEarly(input: SaveOfferInput): { priceMinor: number; endsAt: Date } | null | undefined {
    if (input.earlyPriceMinor === undefined && input.earlyEndsAt === undefined) return undefined;
    const price = input.earlyPriceMinor ?? null;
    const ends = input.earlyEndsAt ?? null;
    if (price === null && ends === null) return null;
    if (price === null || ends === null) {
      throw new BadRequestException('يُرجى تحديد سعر الحجز المبكّر وتاريخ انتهائه معًا');
    }
    if (!Number.isInteger(price) || price < 1 || price >= input.priceMinor) {
      throw new BadRequestException('يجب أن يكون سعر الحجز المبكّر أقل من السعر الأصلي وأكبر من صفر');
    }
    const endsAt = new Date(ends);
    const now = Date.now();
    if (Number.isNaN(endsAt.getTime()) || endsAt.getTime() <= now) {
      throw new BadRequestException('يجب أن يكون تاريخ انتهاء الحجز المبكّر في المستقبل');
    }
    if (endsAt.getTime() - now > MAX_EARLY_DAYS * 86_400_000) {
      throw new BadRequestException('أقصى مدّة للحجز المبكّر سنة واحدة');
    }
    return { priceMinor: price, endsAt };
  }

  private async nextPosition(platformId: string): Promise<number> {
    const last = await this.model
      .findOne({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ position: -1 })
      .select('position')
      .lean();
    return (last?.position ?? -1) + 1;
  }
}
