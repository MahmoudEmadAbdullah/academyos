import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindStudentGroupService } from 'src/domains/courses/access/services/find-student-group.service';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services/find-platform-course.service';
import { TUITION_LIMITS, TUITION_PRICE_KINDS } from 'src/shared/constants';
import { TuitionPrice, TuitionPriceDocument } from '../schemas/tuition-price.schema';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';
import { TuitionKind } from '@academyos/enums';

export interface TuitionPriceInput {
  course: string;
  group?: string | null;
  kind: TuitionKind;
  amountMinor: number;
}

@Injectable()
export class ManageTuitionPricesService {
  constructor(
    @InjectModel(TuitionPrice.name) private readonly model: Model<TuitionPriceDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
  ) {}

  list(platformId: string): Promise<TuitionPriceDocument[]> {
    return this.model.find({ platform: new Types.ObjectId(platformId) }).sort({ createdAt: 1 }).exec();
  }

  async save(platformId: string, userId: string, input: TuitionPriceInput): Promise<TuitionPriceDocument> {
    if (!(TUITION_PRICE_KINDS as readonly TuitionKind[]).includes(input.kind)) throw new BadRequestException('يُرجى اختيار طريقة التسعير');
    const amount = Math.round(input.amountMinor);
    if (!(amount > 0 && amount <= TUITION_LIMITS.maxPriceMinor)) throw new BadRequestException('يُرجى إدخال سعر صحيح');
    const course = await this.findPlatformCourseService.execute(platformId, input.course);
    const group = input.group ? await this.findStudentGroupService.execute(platformId, input.group) : null;
    const filter = { platform: new Types.ObjectId(platformId), course: course._id, group: group ? group._id : null };
    const saved = (await this.model.findOneAndUpdate(
      filter,
      { $set: { kind: input.kind, amountMinor: amount, updatedBy: new Types.ObjectId(userId) } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )) as TuitionPriceDocument;
    this.ensureTuitionChargesService.invalidate(platformId);
    return saved;
  }

  async remove(platformId: string, id: string): Promise<void> {
    const removed = Types.ObjectId.isValid(id)
      ? await this.model.deleteOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId) })
      : { deletedCount: 0 };
    if (!removed.deletedCount) throw new NotFoundException('السعر غير موجود');
    this.ensureTuitionChargesService.invalidate(platformId);
  }
}
