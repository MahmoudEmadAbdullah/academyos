import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { Instructor, InstructorSchema } from './schemas/instructor.schema';
import {
  DeleteInstructorService,
  FindPlatformInstructorsService,
  FindStoreInstructorsService,
  LinkTeacherInstructorService,
  ReorderInstructorsService,
  SaveInstructorService,
  SetCourseInstructorsService,
  TranslateInstructorsService,
} from './services';

const services = [
  SaveInstructorService,
  DeleteInstructorService,
  ReorderInstructorsService,
  SetCourseInstructorsService,
  FindPlatformInstructorsService,
  FindStoreInstructorsService,
  TranslateInstructorsService,
  LinkTeacherInstructorService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Instructor.name, schema: InstructorSchema }]), CoursesModule, TranslationsModule],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class InstructorsModule {}
