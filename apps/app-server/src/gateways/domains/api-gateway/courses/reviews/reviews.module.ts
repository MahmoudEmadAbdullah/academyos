import { Module } from '@nestjs/common';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ReviewsModule } from 'src/domains/courses/reviews/reviews.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CourseReviewsResolver } from './resolvers/course-reviews.resolver';

@Module({
  imports: [ReviewsModule, CoursesModule, StorefrontCacheModule, GatewaySharedModule],
  providers: [CourseReviewsResolver],
})
export class ApiReviewsModule {}
