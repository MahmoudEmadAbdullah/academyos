import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LAYOUT_KEY_PATTERN, LAYOUT_VERSION_PATTERN } from 'src/shared/constants';
import { nextSemver, SEMVER_PATTERN } from 'src/shared/utils/semver.util';
import { ThemeVersion, ThemeVersionDocument } from '../schemas/theme-version.schema';
import { FindThemeByIdService } from './find-theme-by-id.service';
import { FindThemeVersionByIdService } from './find-theme-version-by-id.service';
import { ThemeStatus } from '@academyos/enums';

export interface CreateThemeVersionInput {
  theme: string;
  cloneFrom?: string | null;
  layoutKey?: string;
  layoutVersion?: string;
  designTokens?: Record<string, unknown>;
  settingsSchema?: Record<string, unknown>;
  defaultSettings?: Record<string, unknown>;
  widgetCatalog?: Record<string, unknown>[];
  pages?: Record<string, unknown>[];
  groupsOrder?: string[];
  bump?: 'major' | 'minor' | 'patch';
  semver?: string;
}

@Injectable()
export class CreateThemeVersionService {
  constructor(
    @InjectModel(ThemeVersion.name) private readonly versionModel: Model<ThemeVersionDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
  ) {}

  async execute(input: CreateThemeVersionInput): Promise<ThemeVersionDocument> {
    const theme = await this.findThemeByIdService.execute(input.theme);

    const base = input.cloneFrom
      ? await this.loadClonable(input.cloneFrom, theme._id as Types.ObjectId)
      : null;

    const layoutKey = (input.layoutKey ?? base?.layoutKey ?? '').trim().toLowerCase();
    const layoutVersion = (input.layoutVersion ?? base?.layoutVersion ?? '').trim().toLowerCase();

    if (!LAYOUT_KEY_PATTERN.test(layoutKey)) {
      throw new BadRequestException('معرّف الهيكل غير صالح — حروف صغيرة وشرطات');
    }
    if (!LAYOUT_VERSION_PATTERN.test(layoutVersion)) {
      throw new BadRequestException('يجب أن تكون نسخة الهيكل بالصيغة v1');
    }

    const widgetCatalog = (input.widgetCatalog ?? base?.widgetCatalog ?? []) as never[];
    if (!widgetCatalog.length) {
      throw new BadRequestException('يجب أن يحتوي الكتالوج على مكوّن واحد على الأقل');
    }

    this.assertUniqueKeys(widgetCatalog, 'widgetCatalog');
    const pages = (input.pages ?? base?.pages ?? []) as never[];
    this.assertUniqueKeys(pages, 'pages');

    const latest = await this.versionModel
      .findOne({ theme: theme._id as Types.ObjectId })
      .sort({ version: -1 })
      .select('version semver');

    const semver = this.resolveSemver(input, latest?.semver);

    return this.versionModel.create({
      theme: theme._id,
      version: (latest?.version ?? 0) + 1,
      semver,
      layoutKey,
      layoutVersion,
      designTokens: input.designTokens ?? base?.designTokens ?? {},
      settingsSchema: input.settingsSchema ?? base?.settingsSchema ?? {},
      defaultSettings: input.defaultSettings ?? base?.defaultSettings ?? {},
      widgetCatalog,
      pages,
      groupsOrder: input.groupsOrder ?? base?.groupsOrder,
      status: ThemeStatus.DRAFT,
    });
  }

  private resolveSemver(input: CreateThemeVersionInput, latest?: string | null): string {
    if (!input.semver) return nextSemver(latest, input.bump ?? 'patch');

    const explicit = input.semver.trim();
    if (!SEMVER_PATTERN.test(explicit)) {
      throw new BadRequestException('يجب أن يكون رقم النسخة بالصيغة 1.0.0');
    }
    return explicit;
  }

  private async loadClonable(versionId: string, themeId: Types.ObjectId) {
    const version = await this.findThemeVersionByIdService.execute(versionId);
    if (String(version.theme) !== String(themeId)) {
      throw new BadRequestException('النسخة المصدر لا تنتمي لهذا القالب');
    }
    return version;
  }

  private assertUniqueKeys(items: { key?: string }[], field: string): void {
    const keys = items.map((item) => item?.key);
    if (keys.some((key) => !key)) {
      throw new BadRequestException(`يجب أن يكون لكل عنصر في ${field} مفتاح key`);
    }
    if (new Set(keys).size !== keys.length) {
      throw new BadRequestException(`فيه key مكرر في ${field}`);
    }
  }
}
