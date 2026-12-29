import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import {
  ThemeVersionDocument,
  ThemeWidgetDefinition,
} from '../../themes/schemas/theme-version.schema';
import { ThemePage, ThemePageDocument, PageSection } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

export interface DroppedSection {
  page: string;
  widget: string;
  reason: string;
}

export interface MigrationResult {
  pages: number;
  keptSections: number;
  dropped: DroppedSection[];
}

@Injectable()
export class MigratePagesToVersionService {
  private readonly logger = new Logger(MigratePagesToVersionService.name);

  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  async execute(
    platformThemeId: Types.ObjectId,
    version: ThemeVersionDocument,
  ): Promise<MigrationResult> {
    const existing = await this.pageModel.find({
      platformTheme: platformThemeId,
      state: ThemePageState.PUBLISHED,
      deleted: false,
    });

    const byKey = new Map(existing.map((page) => [page.key, page]));
    const widgets = new Map(version.widgetCatalog.map((widget) => [widget.key, widget]));

    const dropped: DroppedSection[] = [];
    let keptSections = 0;

    const documents = version.pages.map((definition) => {
      const current = byKey.get(definition.key);

      if (!current) {
        return this.fromDefinition(platformThemeId, definition);
      }

      const defaults = this.defaultsByWidget(definition.sections ?? []);
      const sections: PageSection[] = [];

      for (const section of current.sections) {
        const widget = widgets.get(section.widget);

        if (!widget) {
          dropped.push({
            page: definition.key,
            widget: section.widget,
            reason: 'المكوّن غير موجود في النسخة الجديدة',
          });
          continue;
        }

        sections.push(this.migrateSection(section, widget, defaults.get(section.widget)));
        keptSections++;
      }

      return {
        platformTheme: platformThemeId,
        key: current.key,
        title: current.title,
        slug: current.slug,
        kind: definition.kind,
        allowAdd: definition.allowAdd,
        allowRemove: definition.allowRemove,
        allowReorder: definition.allowReorder,
        state: ThemePageState.PUBLISHED,
        isSystem: true,
        seo: current.seo ?? {},
        sections,
      };
    });

    await this.pageModel.deleteMany({ platformTheme: platformThemeId });
    if (documents.length) await this.pageModel.insertMany(documents);

    this.logger.log(
      `pages migrated · theme=${platformThemeId} pages=${documents.length} kept=${keptSections} dropped=${dropped.length}`,
    );

    return { pages: documents.length, keptSections, dropped };
  }

  private defaultsByWidget(sections: Record<string, unknown>[]): Map<string, Record<string, unknown>> {
    const map = new Map<string, Record<string, unknown>>();
    for (const section of sections) {
      const widget = String(section.widget);
      if (!map.has(widget)) map.set(widget, (section.settings as Record<string, unknown>) ?? {});
    }
    return map;
  }

  private migrateSection(
    section: PageSection,
    widget: ThemeWidgetDefinition,
    defaults: Record<string, unknown> = {},
  ): PageSection {
    const schema = (widget.settingsSchema ?? {}) as Record<string, { required?: boolean }>;
    const settings: Record<string, unknown> = {};

    for (const [field, rules] of Object.entries(schema)) {
      if (section.settings?.[field] !== undefined) {
        settings[field] = section.settings[field];
        continue;
      }
      if (defaults[field] !== undefined) {
        settings[field] = defaults[field];
        continue;
      }
      if (rules?.required) settings[field] = '';
    }

    const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, unknown>;

    return {
      id: section.id,
      widget: section.widget,
      visible: section.visible,
      settings,
      blocks: (section.blocks ?? []).filter((block) => blockSchemas[block.type] !== undefined),
    } as PageSection;
  }

  private fromDefinition(platformThemeId: Types.ObjectId, definition: { key: string; title: string; slug: string; kind?: string; allowAdd?: boolean; allowRemove?: boolean; allowReorder?: boolean; sections?: Record<string, unknown>[] }) {
    return {
      platformTheme: platformThemeId,
      key: definition.key,
      title: definition.title,
      slug: definition.slug,
      kind: definition.kind,
      allowAdd: definition.allowAdd,
      allowRemove: definition.allowRemove,
      allowReorder: definition.allowReorder,
      state: ThemePageState.PUBLISHED,
      isSystem: true,
      sections: (definition.sections ?? []).map((raw) => ({
        id: `sec_${ulid()}`,
        widget: String(raw.widget),
        visible: raw.visible !== false,
        settings: (raw.settings as Record<string, unknown>) ?? {},
        blocks: ((raw.blocks as Record<string, unknown>[] | undefined) ?? []).map((block) => ({
          id: `blk_${ulid()}`,
          type: String(block.type),
          settings: (block.settings as Record<string, unknown>) ?? {},
        })),
      })),
    };
  }
}
