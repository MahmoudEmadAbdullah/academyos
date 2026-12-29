import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StudentProfileResolver } from './student-profile.resolver';

@Module({
  imports: [PlatformAccountsModule, CoursesDomainModule, ExamsDomainModule, RenderModule, GatewaySharedModule],
  providers: [StudentProfileResolver],
})
export class ApiStudentProfileModule {}
