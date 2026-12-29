import { Module } from '@nestjs/common';
import { ApiCoursesModule } from './courses/courses.module';
import { ApiAccessModule } from './access/access.module';
import { ApiProgressModule } from './progress/progress.module';
import { ApiCertificatesModule } from './certificates/certificates.module';
import { ApiReviewsModule } from './reviews/reviews.module';
import { ApiScheduleModule } from './schedule/schedule.module';
import { ApiInstructorsModule } from './instructors/instructors.module';
import { ApiCategoriesModule } from './categories/categories.module';

@Module({ imports: [ApiCoursesModule, ApiAccessModule, ApiProgressModule, ApiCertificatesModule, ApiReviewsModule, ApiScheduleModule, ApiInstructorsModule, ApiCategoriesModule] })
export class ApiCoursesDomainModule {}
