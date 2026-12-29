import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindThemeByIdService, FindThemeVersionByIdService } from '../../themes/services';
import {
  MigratePagesToVersionService,
  type MigrationResult,
} from '../../theme-pages/services';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';
import { currentEditorTheme } from 'src/gateways/shared/context/editor-scope';
import { FindActivePlatformThemeService } from './find-active-platform-theme.service';
import { FindPlatformThemeByIdService } from './find-platform-theme-by-id.service';
import { ThemeStatus } from '@academyos/enums';

export interface UpgradeResult {
  platformTheme: PlatformThemeDocument;
  fromVersion: number;
  toVersion: number;
  migration: MigrationResult;
}

@Injectable()
export class UpgradePlatformThemeService {
  private readonly logger = new Logger(UpgradePlatformThemeService.name);

  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly findActivePlatformThemeService: FindActivePlatformThemeService,
    private readonly findPlatformThemeByIdService: FindPlatformThemeByIdService,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly migratePagesToVersionService: MigratePagesToVersionService,
  ) {}

  async execute(platformId: string, targetVersionId?: string): Promise<UpgradeResult> {
    const scoped = currentEditorTheme();

    const platformTheme = scoped
      ? await this.findPlatformThemeByIdService.execute(platformId, scoped)
      : await this.findActivePlatformThemeService.execute(platformId);

    if (!platformTheme) throw new BadRequestException('المنصة ليس لها قالب مفعّل');

    const current = await this.findThemeVersionByIdService.execute(
      String(platformTheme.themeVersion),
    );

    const theme = await this.findThemeByIdService.execute(String(platformTheme.theme));

    const targetId = targetVersionId ?? (theme.latestVersion ? String(theme.latestVersion) : null);
    if (!targetId) throw new BadRequestException('لا توجد نسخة أحدث متاحة');

    const target = await this.findThemeVersionByIdService.execute(targetId);

    if (String(target.theme) !== String(theme._id)) {
      throw new BadRequestException('النسخة لا تنتمي لنفس القالب — استخدم تفعيل قالب');
    }
    if (target.status !== ThemeStatus.PUBLISHED) {
      throw new BadRequestException('النسخة غير منشورة');
    }
    if (target.version === current.version) {
      throw new BadRequestException('المنصة على أحدث نسخة بالفعل');
    }
    if (target.version < current.version) {
      throw new BadRequestException('الرجوع لنسخة أقدم غير مدعوم');
    }

    const migration = await this.migratePagesToVersionService.execute(
      platformTheme._id as Types.ObjectId,
      target,
    );

    platformTheme.themeVersion = target._id as never;
    platformTheme.layoutKey = target.layoutKey;
    platformTheme.layoutVersion = target.layoutVersion;

    platformTheme.designTokens = this.sanitizeTokens(
      { ...target.designTokens, ...platformTheme.designTokens },
      target,
    );
    platformTheme.settings = { ...target.defaultSettings, ...platformTheme.settings };

    platformTheme.draftDesignTokens = null;
    platformTheme.draftSettings = null;
    platformTheme.lastPublishedAt = new Date();

    await platformTheme.save();

    this.logger.log(
      `theme upgraded · platform=${platformId} ${theme.key} v${current.version} → v${target.version}`,
    );

    return {
      platformTheme,
      fromVersion: current.version,
      toVersion: target.version,
      migration,
    };
  }

  private sanitizeTokens(
    tokens: Record<string, unknown>,
    version: { settingsSchema: Record<string, unknown>; designTokens: Record<string, unknown> },
  ): Record<string, unknown> {
    const schema = version.settingsSchema as Record<
      string,
      Record<string, { type?: string; options?: unknown[] }>
    >;

    const result = { ...tokens };

    for (const [group, fields] of Object.entries(schema ?? {})) {
      const current = result[group];
      if (!current || typeof current !== 'object') continue;

      const fallback = (version.designTokens?.[group] ?? {}) as Record<string, unknown>;
      const next = { ...(current as Record<string, unknown>) };

      for (const [field, rules] of Object.entries(fields ?? {})) {
        if (rules?.type !== 'select' || !rules.options) continue;
        if (rules.options.includes(next[field])) continue;

        this.logger.log(`token reset · ${group}.${field} → ${String(fallback[field])}`);
        next[field] = fallback[field];
      }

      result[group] = next;
    }

    return result;
  }
}
