import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessModule } from '../access/access.module';
import { CoursesModule } from '../courses/courses.module';
import { ProgressModule } from '../progress/progress.module';
import { CourseReview, CourseReviewSchema } from './schemas/course-review.schema';
import {
  CheckReviewEligibilityService,
  DeleteCourseReviewService,
  FindCourseReviewsService,
  ModerateCourseReviewService,
  RecomputeCourseRatingService,
  SaveCourseReviewService,
} from './services';

const services = [
  CheckReviewEligibilityService,
  DeleteCourseReviewService,
  FindCourseReviewsService,
  ModerateCourseReviewService,
  RecomputeCourseRatingService,
  SaveCourseReviewService,
];

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([{ name: CourseReview.name, schema: CourseReviewSchema }]),
    CoursesModule,
    AccessModule,
    ProgressModule,
  ],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class ReviewsModule {}
