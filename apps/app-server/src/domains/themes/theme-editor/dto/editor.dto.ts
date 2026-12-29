import { PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';

export interface EditableContext {
  platformTheme: PlatformThemeDocument;
  version: ThemeVersionDocument;
}

export interface EditablePage extends EditableContext {
  page: ThemePageDocument;
}

export interface SectionInput {
  widget: string;
  settings?: Record<string, unknown>;
  blocks?: Array<{ type: string; settings?: Record<string, unknown> }>;
  position?: number;
}
