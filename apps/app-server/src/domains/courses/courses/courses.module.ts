import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HelpersModule } from 'src/shared/helpers/helpers.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { Course, CourseSchema } from './schemas/course.schema';
import { CourseSection, CourseSectionSchema } from './schemas/course-section.schema';
import { Lesson, LessonSchema } from './schemas/lesson.schema';
import {
  AssertCourseSlugService,
  CountPlatformsCoursesService,
  CreateCourseSectionService,
  CreateCourseService,
  CreateLessonService,
  DeleteCourseSectionService,
  DeleteCourseService,
  DeleteLessonService,
  FindCourseSectionService,
  FindLessonService,
  SetLessonHomeworkService,
  FindPlatformCourseService,
  FindPlatformCoursesService,
  FindPublishedCourseService,
  FindPublishedCoursesByIdsService,
  FindPublishedCoursesService,
  FindPublishedLessonService,
  GetCourseOutlineService,
  MoveCourseItemService,
  NextCoursePositionService,
  PublishCourseService,
  ReorderCourseItemsService,
  ReorderCoursesService,
  UpdateCourseSectionService,
  UpdateCourseService,
  UpdateLessonService,
  CountPlatformCoursesService,
} from './services';

const services = [
  CountPlatformCoursesService,
  AssertCourseSlugService,
  CountPlatformsCoursesService,
  CreateCourseSectionService,
  CreateCourseService,
  CreateLessonService,
  DeleteCourseSectionService,
  DeleteCourseService,
  DeleteLessonService,
  FindCourseSectionService,
  FindLessonService,
  SetLessonHomeworkService,
  FindPlatformCourseService,
  FindPlatformCoursesService,
  FindPublishedCourseService,
  FindPublishedCoursesByIdsService,
  FindPublishedCoursesService,
  FindPublishedLessonService,
  GetCourseOutlineService,
  MoveCourseItemService,
  NextCoursePositionService,
  PublishCourseService,
  ReorderCourseItemsService,
  ReorderCoursesService,
  UpdateCourseSectionService,
  UpdateCourseService,
  UpdateLessonService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: CourseSection.name, schema: CourseSectionSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
    HelpersModule,
    MediaModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class CoursesModule {}
