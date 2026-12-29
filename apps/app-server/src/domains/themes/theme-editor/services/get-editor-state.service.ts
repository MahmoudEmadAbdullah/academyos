import { Injectable } from '@nestjs/common';
import { DEFAULT_GROUPS_ORDER } from 'src/shared/constants';
import { FindPlatformThemePagesService, HasDraftPagesService } from '../../theme-pages/services';
import { PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ThemeWidgetDefinition } from '../../themes/schemas/theme-version.schema';
import { FindEditableThemeService } from './find-editable-theme.service';
import { ThemePageState, WidgetZone } from '@academyos/enums';

export interface EditorState {
  platformTheme: PlatformThemeDocument;
  widgetCatalog: ThemeWidgetDefinition[];
  settingsSchema: Record<string, unknown>;
  designTokens: Record<string, unknown>;
  settings: Record<string, unknown>;
  pages: ThemePageDocument[];
  hasUnpublishedChanges: boolean;
  groupsOrder: string[];
}

@Injectable()
export class GetEditorStateService {
  constructor(
    private readonly findEditableThemeService: FindEditableThemeService,
    private readonly findPlatformThemePagesService: FindPlatformThemePagesService,
    private readonly hasDraftPagesService: HasDraftPagesService,
  ) {}

  async execute(platformId: string): Promise<EditorState> {
    const { platformTheme, version } = await this.findEditableThemeService.execute(platformId);
    const themeId = platformTheme._id as never;

    const [published, drafts, hasDraftPages] = await Promise.all([
      this.findPlatformThemePagesService.execute(themeId, ThemePageState.PUBLISHED),
      this.findPlatformThemePagesService.execute(themeId, ThemePageState.DRAFT),
      this.hasDraftPagesService.execute(themeId),
    ]);

    const draftKeys = new Set(drafts.map((page) => page.key));
    const pages = [...drafts, ...published.filter((page) => !draftKeys.has(page.key))];

    const hasSettingsDraft =
      platformTheme.draftDesignTokens !== null || platformTheme.draftSettings !== null;

    return {
      platformTheme,
      widgetCatalog: version.widgetCatalog.map((widget) => ({
        key: widget.key,
        name: widget.name,
        icon: widget.icon ?? null,
        settingsSchema: widget.settingsSchema ?? {},
        blockSchemas: widget.blockSchemas ?? {},
        maxInstances: widget.maxInstances ?? null,
        zones: widget.zones?.length ? widget.zones : [WidgetZone.MAIN],
      })) as ThemeWidgetDefinition[],
      settingsSchema: version.settingsSchema,
      designTokens: platformTheme.draftDesignTokens ?? platformTheme.designTokens ?? {},
      settings: platformTheme.draftSettings ?? platformTheme.settings ?? {},
      pages,
      hasUnpublishedChanges: hasDraftPages || hasSettingsDraft,
      groupsOrder: version.groupsOrder?.length ? version.groupsOrder : DEFAULT_GROUPS_ORDER,
    };
  }
}
