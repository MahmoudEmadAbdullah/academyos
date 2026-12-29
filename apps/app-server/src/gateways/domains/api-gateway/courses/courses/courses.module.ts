import { MediaModule } from 'src/domains/media/media/media.module';
import { CdnStreamingModule } from 'src/domains/cdn/streaming/streaming.module';
import { CdnFilesModule } from 'src/domains/cdn/files/files.module';
import { Module } from '@nestjs/common';
import { InstructorsModule } from 'src/domains/courses/instructors/instructors.module';
import { CategoriesModule } from 'src/domains/courses/categories/categories.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { ProgressModule } from 'src/domains/courses/progress/progress.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { PlatformCoursesQuery } from './queries/platform-courses.query';
import { CourseCoverResolver } from './queries/course-cover.resolver';
import { StoreCoursesQuery } from './queries/store-courses.query';
import { CourseMutations } from './mutations/course.mutations';
import { CourseTreeMutations } from './mutations/course-tree.mutations';

@Module({
  imports: [
    CoursesModule,
    InstructorsModule,
    CategoriesModule,
    TranslationsModule,
    AccessModule,
    GatewaySharedModule,
    PlatformResolverModule,
    RenderModule,
    PlatformAccountsModule,
    MediaModule,
    CdnStreamingModule,
    CdnFilesModule,
    ProgressModule,
    StorefrontCacheModule,
  ],
  providers: [CourseCoverResolver, PlatformCoursesQuery, StoreCoursesQuery, CourseMutations, CourseTreeMutations],
})
export class ApiCoursesModule {}
