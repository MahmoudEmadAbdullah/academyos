import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Theme, ThemeSchema } from './schemas/theme.schema';
import { ThemeVersion, ThemeVersionSchema } from './schemas/theme-version.schema';
import {
  FindThemeByIdService,
  FindThemeVersionByIdService,
  FindPublishedThemesService,
  FindDefaultThemeVersionService,
  EnsureDefaultThemeService,
  EnsureThemeShowcaseService,
  FindAllThemesService,
  FindThemeVersionsService,
  CreateThemeService,
  UpdateThemeService,
  CreateThemeVersionService,
  PublishThemeVersionService,
  SetDefaultThemeService,
  ArchiveThemeService,
  CountThemeInstallService,
} from './services';

const services = [
  CountThemeInstallService,
  FindThemeByIdService,
  FindThemeVersionByIdService,
  FindPublishedThemesService,
  FindDefaultThemeVersionService,
  EnsureDefaultThemeService,
  EnsureThemeShowcaseService,
  FindAllThemesService,
  FindThemeVersionsService,
  CreateThemeService,
  UpdateThemeService,
  CreateThemeVersionService,
  PublishThemeVersionService,
  SetDefaultThemeService,
  ArchiveThemeService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Theme.name, schema: ThemeSchema },
      { name: ThemeVersion.name, schema: ThemeVersionSchema },
    ]),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class ThemesModule implements OnModuleInit {
  constructor(
    private readonly ensureDefaultTheme: EnsureDefaultThemeService,
    private readonly ensureThemeShowcase: EnsureThemeShowcaseService,
  ) {}

  async onModuleInit() {
    await this.ensureDefaultTheme.execute();
    await this.ensureThemeShowcase.execute();
  }
}
