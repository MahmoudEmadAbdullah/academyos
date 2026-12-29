import { Module } from '@nestjs/common';
import { ThemesModule } from '../themes/themes.module';
import { ThemePagesModule } from '../theme-pages/theme-pages.module';
import { PlatformThemesModule } from '../platform-themes/platform-themes.module';
import { StorefrontCacheModule } from '../storefront-cache/storefront-cache.module';
import {
  ValidateWidgetSettingsService,
  FindEditableThemeService,
  FindEditablePageService,
  ApplyPageUpdateService,
  AddSectionService,
  UpdateSectionService,
  ToggleSectionService,
  ReorderSectionsService,
  RemoveSectionService,
  AddBlockService,
  UpdateBlockService,
  RemoveBlockService,
  ReorderBlocksService,
  UpdatePageMetaService,
  UpdateThemeSettingsService,
  GetEditorStateService,
  PublishThemeChangesService,
  DiscardThemeChangesService,
  ResetThemeToDefaultsService,
} from './services';

const services = [
  ValidateWidgetSettingsService,
  FindEditableThemeService,
  FindEditablePageService,
  ApplyPageUpdateService,
  AddSectionService,
  UpdateSectionService,
  ToggleSectionService,
  ReorderSectionsService,
  RemoveSectionService,
  AddBlockService,
  UpdateBlockService,
  RemoveBlockService,
  ReorderBlocksService,
  UpdatePageMetaService,
  UpdateThemeSettingsService,
  GetEditorStateService,
  PublishThemeChangesService,
  DiscardThemeChangesService,
  ResetThemeToDefaultsService,
];

@Module({
  imports: [ThemesModule, ThemePagesModule, PlatformThemesModule, StorefrontCacheModule],
  providers: [...services],
  exports: [...services],
})
export class ThemeEditorModule {}
