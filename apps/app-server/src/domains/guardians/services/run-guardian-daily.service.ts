import { Injectable, Logger } from '@nestjs/common';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { cairoClock } from '../utils/guardian-report.util';
import { BuildGuardianReportsService } from './build-guardian-reports.service';
import { GuardianSettingsService } from './guardian-settings.service';

@Injectable()
export class RunGuardianDailyService {
  private readonly logger = new Logger(RunGuardianDailyService.name);

  constructor(
    private readonly guardianSettingsService: GuardianSettingsService,
    private readonly buildGuardianReportsService: BuildGuardianReportsService,
  ) {}

  async execute(now = new Date()): Promise<number> {
    const platforms = await this.guardianSettingsService.claimDailyReports(cairoDay(now), cairoClock(now));
    let written = 0;
    for (const platform of platforms) {
      try {
        written += await this.buildGuardianReportsService.run(platform, now);
      } catch (error) {
        this.logger.warn(`guardian-daily · ${String(platform)} · ${(error as Error).message}`);
      }
    }
    return written;
  }
}
