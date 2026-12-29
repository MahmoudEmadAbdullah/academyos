import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThemesModule } from '../themes/themes.module';
import { ThemePagesModule } from '../theme-pages/theme-pages.module';
import { PlatformTheme, PlatformThemeSchema } from './schemas/platform-theme.schema';
import {
  FindActivePlatformThemeService,
  FindPlatformThemeByIdService,
  ActivateThemeService,
  ActivateDefaultThemeService,
  RemovePlatformThemesService,
  UpgradePlatformThemeService,
  FindThemeUpdateService,
  CountPlatformsOnVersionService,
  SummarizePlatformThemesService,
  ListPlatformThemesService,
  PublishPlatformThemeService,
  RenamePlatformThemeService,
  DeletePlatformThemeService,
  CountThemeCopiesService,
  EnsureThemeInstallCountsService,
} from './services';

const services = [
  EnsureThemeInstallCountsService,
  CountThemeCopiesService,
  FindActivePlatformThemeService,
  FindPlatformThemeByIdService,
  ActivateThemeService,
  ActivateDefaultThemeService,
  RemovePlatformThemesService,
  UpgradePlatformThemeService,
  FindThemeUpdateService,
  CountPlatformsOnVersionService,
  SummarizePlatformThemesService,
  ListPlatformThemesService,
  PublishPlatformThemeService,
  RenamePlatformThemeService,
  DeletePlatformThemeService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PlatformTheme.name, schema: PlatformThemeSchema }]),
    ThemesModule,
    ThemePagesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformThemesModule implements OnModuleInit {
  constructor(private readonly ensureThemeInstallCounts: EnsureThemeInstallCountsService) {}

  async onModuleInit() {
    await this.ensureThemeInstallCounts.execute().catch(() => undefined);
  }
}
