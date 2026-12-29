import { Module } from '@nestjs/common';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { RetentionDomainModule } from 'src/domains/retention/retention.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ExamGradingResolver } from './resolvers/exam-grading.resolver';
import { ExamsResolver } from './resolvers/exams.resolver';
import { PaperExamsResolver } from './resolvers/paper-exams.resolver';
import { QuestionBanksResolver } from './resolvers/question-banks.resolver';
import { StoreExamsResolver } from './resolvers/store-exams.resolver';
import { StorePracticeResolver } from './resolvers/store-practice.resolver';
import { HomeworkResolver } from './resolvers/homework.resolver';
import { LearningResolver } from './resolvers/learning.resolver';
import { ProgressModule } from 'src/domains/courses/progress/progress.module';

@Module({
  imports: [
    ExamsDomainModule,
    CoursesModule,
    ProgressModule,
    GatewaySharedModule,
    RetentionDomainModule,
  ],
  providers: [
    QuestionBanksResolver,
    ExamsResolver,
    ExamGradingResolver,
    PaperExamsResolver,
    StoreExamsResolver,
    StorePracticeResolver,
    HomeworkResolver,
    LearningResolver,
  ],
})
export class ApiExamsDomainModule {}
