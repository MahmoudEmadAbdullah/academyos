import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { CourseCategory, CourseCategorySchema } from './schemas/course-category.schema';
import { CourseCatalogSettings, CourseCatalogSettingsSchema } from './schemas/course-catalog-settings.schema';
import {
  ApplyCategoryPresetService,
  CourseCatalogSettingsService,
  DeleteCourseCategoryService,
  FindPlatformCategoriesService,
  FindStoreCategoriesService,
  ReorderCourseCategoriesService,
  SaveCourseCategoryService,
  SetCourseCategoriesService,
  TranslateCategoriesService,
} from './services';

const services = [
  SaveCourseCategoryService,
  DeleteCourseCategoryService,
  ReorderCourseCategoriesService,
  SetCourseCategoriesService,
  FindPlatformCategoriesService,
  FindStoreCategoriesService,
  CourseCatalogSettingsService,
  ApplyCategoryPresetService,
  TranslateCategoriesService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CourseCategory.name, schema: CourseCategorySchema },
      { name: CourseCatalogSettings.name, schema: CourseCatalogSettingsSchema },
    ]),
    CoursesModule,
    TranslationsModule,
  ],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class CategoriesModule {}
