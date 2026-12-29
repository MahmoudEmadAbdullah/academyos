import { Injectable } from '@nestjs/common';
import { FindThemeByIdService, FindThemeVersionByIdService } from '../../themes/services';
import { PlatformThemeDocument } from '../schemas/platform-theme.schema';
import { ThemeStatus } from '@academyos/enums';

export interface ThemeUpdate {
  available: boolean;
  currentVersion: number;
  latestVersion: number | null;
}

@Injectable()
export class FindThemeUpdateService {
  constructor(
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
  ) {}

  async execute(platformTheme: PlatformThemeDocument): Promise<ThemeUpdate> {
    const current = await this.findThemeVersionByIdService.execute(
      String(platformTheme.themeVersion),
    );

    const theme = await this.findThemeByIdService.execute(String(platformTheme.theme));
    if (!theme.latestVersion) {
      return { available: false, currentVersion: current.version, latestVersion: null };
    }

    const latest = await this.findThemeVersionByIdService
      .execute(String(theme.latestVersion))
      .catch(() => null);

    const available =
      !!latest && latest.status === ThemeStatus.PUBLISHED && latest.version > current.version;

    return {
      available,
      currentVersion: current.version,
      latestVersion: latest?.version ?? null,
    };
  }
}
