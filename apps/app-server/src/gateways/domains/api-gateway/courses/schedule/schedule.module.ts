import { Module } from '@nestjs/common';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { AttendanceDomainModule } from 'src/domains/attendance/attendance.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { ScheduleResolver } from './schedule.resolver';
import { ScheduleTemplatesResolver } from './schedule-templates.resolver';
import { ScheduleBoardsResolver } from './schedule-boards.resolver';

@Module({
  imports: [CoursesDomainModule, ExamsDomainModule, AttendanceDomainModule, GatewaySharedModule, StorefrontCacheModule],
  providers: [ScheduleResolver, ScheduleTemplatesResolver, ScheduleBoardsResolver],
})
export class ApiScheduleModule {}
