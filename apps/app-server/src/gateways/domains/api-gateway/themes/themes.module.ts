import { Module } from '@nestjs/common';
import { ApiRenderModule } from './render/render.module';
import { ApiPlatformThemesModule } from './platform-themes/platform-themes.module';
import { ApiThemeEditorModule } from './theme-editor/theme-editor.module';

@Module({ imports: [ApiRenderModule, ApiPlatformThemesModule, ApiThemeEditorModule] })
export class ApiThemesDomainModule {}
