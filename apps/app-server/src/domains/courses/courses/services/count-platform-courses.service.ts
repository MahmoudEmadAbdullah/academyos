import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import { Course, CourseDocument } from '../schemas/course.schema';

@Injectable()
export class CountPlatformCoursesService implements OnModuleInit {
  constructor(
    @InjectModel(Course.name) private readonly model: Model<CourseDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('courses', (platformId) => this.execute(platformId));
  }

  execute(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: new Types.ObjectId(platformId), deleted: false });
  }
}
