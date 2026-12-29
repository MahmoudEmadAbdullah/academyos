import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { SyncSubscriptionAccessService, TuitionSettingsService } from 'src/domains/tuition/tuition/services';

@Injectable()
export class TuitionAccessJob {
  static readonly jobName = 'tuition-access';
  static readonly interval = '1 hour';

  private readonly logger = new Logger(TuitionAccessJob.name);

  constructor(
    private readonly settingsService: TuitionSettingsService,
    private readonly syncService: SyncSubscriptionAccessService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  define(agenda: Agenda): void {
    agenda.define(TuitionAccessJob.jobName, async () => {
      try {
        let students = 0;
        for (const platformId of await this.settingsService.linkedPlatforms()) {
          const platform = await this.findPlatformByIdService.execute(platformId).catch(() => null);
          if (!platform) continue;
          const currency = await this.resolvePlatformCurrencyService.execute(platform);
          students += await this.syncService.platform(platformId, currency);
        }
        const refrozen = await this.syncService.refreeze();
        if (students || refrozen) this.logger.log(`tuition access · ${students} students · ${refrozen} frozen subscriptions`);
      } catch (error) {
        this.logger.error(`tuition-access failed · ${(error as Error).message}`);
      }
    });
  }
}
