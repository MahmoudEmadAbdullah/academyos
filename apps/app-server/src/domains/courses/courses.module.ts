import { Module } from '@nestjs/common';
import { AccessModule } from './access/access.module';
import { CertificatesModule } from './certificates/certificates.module';
import { CoursesModule } from './courses/courses.module';
import { ProgressModule } from './progress/progress.module';
import { ReviewsModule } from './reviews/reviews.module';
import { InstructorsModule } from './instructors/instructors.module';
import { ClassScheduleModule } from './schedule/schedule.module';
import { CategoriesModule } from './categories/categories.module';

@Module({
  imports: [CoursesModule, AccessModule, ProgressModule, CertificatesModule, ReviewsModule, ClassScheduleModule, InstructorsModule, CategoriesModule],
  exports: [CoursesModule, AccessModule, ProgressModule, CertificatesModule, ReviewsModule, ClassScheduleModule, InstructorsModule, CategoriesModule],
})
export class CoursesDomainModule {}
