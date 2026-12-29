import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { FindPlatformCourseService } from '../../courses/services/find-platform-course.service';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';
import { FindStudentGroupService } from './find-student-group.service';
import { LearningEvents } from 'src/domains/events/events/emitters';
import { EntitlementScope, EntitlementSource } from '@academyos/enums';

export interface GrantAccessInput {
  student?: string | null;
  group?: string | null;
  scope: EntitlementScope;
  course?: string | null;
  endsAt?: Date | null;
  grantedBy?: string | null;
}

@Injectable()
export class GrantAccessService {
  constructor(
    @InjectModel(Entitlement.name) private readonly model: Model<EntitlementDocument>,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly learningEvents: LearningEvents,
  ) {}

  async execute(platformId: string, input: GrantAccessInput): Promise<EntitlementDocument> {
    if (Boolean(input.student) === Boolean(input.group)) {
      throw new BadRequestException('التصريح لطالب أو لمجموعة — واحد بس');
    }

    if (input.endsAt && input.endsAt.getTime() <= Date.now()) {
      throw new BadRequestException('يجب أن يكون تاريخ الانتهاء في المستقبل');
    }

    let platformAccount: Types.ObjectId | null = null;
    let group: Types.ObjectId | null = null;

    if (input.student) {
      const found = await this.findPlatformAccountService.byId(platformId, input.student);
      if (!found) throw new BadRequestException('الطالب غير موجود');
      platformAccount = found._id as Types.ObjectId;
    } else {
      group = (await this.findStudentGroupService.execute(platformId, input.group!))._id as Types.ObjectId;
    }

    if (input.scope === EntitlementScope.COURSES) {
      throw new BadRequestException('يكون المنح لكورس واحد أو لجميع الكورسات — أمّا الباقات فتُباع من العروض');
    }

    let course: Types.ObjectId | null = null;
    if (input.scope === EntitlementScope.COURSE) {
      if (!input.course) throw new BadRequestException('يُرجى اختيار الكورس');
      course = (await this.findPlatformCourseService.execute(platformId, input.course))._id as Types.ObjectId;
    }

    const entitlement = await this.model.create({
      platform: new Types.ObjectId(platformId),
      platformAccount,
      group,
      scope: input.scope,
      course,
      source: EntitlementSource.GRANT,
      startsAt: new Date(),
      endsAt: input.endsAt ?? null,
      grantedBy: input.grantedBy ? new Types.ObjectId(input.grantedBy) : null,
    });

    if (platformAccount) {
      this.learningEvents.enrollmentGranted({
        platform: platformId,
        platformAccount,
        source: 'grant',
        ref: entitlement._id as Types.ObjectId,
        scope: input.scope,
        course,
        by: input.grantedBy,
      });
    } else if (group) {
      this.learningEvents.groupAccessGranted({
        platform: platformId,
        group,
        entitlement: entitlement._id as Types.ObjectId,
        scope: input.scope,
        by: input.grantedBy,
      });
    }

    return entitlement;
  }
}
