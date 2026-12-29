import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MediaModule } from 'src/domains/media/media/media.module';
import { AccessModule } from '../access/access.module';
import { CoursesModule } from '../courses/courses.module';
import { LessonProgress, LessonProgressSchema } from './schemas/lesson-progress.schema';
import {
  CompleteLessonService,
  FindCourseProgressService,
  FindStudentProgressService,
  GetCourseCompletionService,
  RecordLessonProgressService,
  AnswerCheckpointService,
  FindPassedCheckpointsService,
  FindLessonCheckpointAnswersService,
  AnnounceCourseCompletionService,
  GetCoursesPerformanceService,
  GetCourseLearnersProgressService,
  GetLessonHeatmapService,
  GetLessonFollowUpService,
  FindStudentLessonsService,
} from './services';

const services = [
  GetLessonFollowUpService,
  FindStudentLessonsService,
  CompleteLessonService,
  FindCourseProgressService,
  FindStudentProgressService,
  GetCourseCompletionService,
  RecordLessonProgressService,
  AnswerCheckpointService,
  FindPassedCheckpointsService,
  FindLessonCheckpointAnswersService,
  AnnounceCourseCompletionService,
  GetCoursesPerformanceService,
  GetCourseLearnersProgressService,
  GetLessonHeatmapService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: LessonProgress.name, schema: LessonProgressSchema }]),
    MediaModule,
    CoursesModule,
    AccessModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class ProgressModule {}
