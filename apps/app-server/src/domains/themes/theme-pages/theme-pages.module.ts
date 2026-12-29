import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThemePage, ThemePageSchema } from './schemas/theme-page.schema';
import {
  CreatePagesFromVersionService,
  FindPublishedPageService,
  FindPageByKeyService,
  FindPlatformThemePagesService,
  EnsurePageDraftService,
  HasDraftPagesService,
  FindThemesWithDraftPagesService,
  PublishPageDraftsService,
  DiscardPageDraftsService,
  RemovePlatformThemePagesService,
  MigratePagesToVersionService,
} from './services';

const services = [
  CreatePagesFromVersionService,
  FindPublishedPageService,
  FindPageByKeyService,
  FindPlatformThemePagesService,
  EnsurePageDraftService,
  HasDraftPagesService,
  FindThemesWithDraftPagesService,
  PublishPageDraftsService,
  DiscardPageDraftsService,
  RemovePlatformThemePagesService,
  MigratePagesToVersionService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: ThemePage.name, schema: ThemePageSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class ThemePagesModule {}
