import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunCheckoutRecoveryService } from 'src/domains/retention/services';

@Injectable()
export class CheckoutRecoveryJob {
  static readonly jobName = 'checkout-recovery';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(CheckoutRecoveryJob.name);

  constructor(private readonly runCheckoutRecoveryService: RunCheckoutRecoveryService) {}

  define(agenda: Agenda): void {
    agenda.define(CheckoutRecoveryJob.jobName, { lockLifetime: CheckoutRecoveryJob.lockLifetime }, async () => {
      try {
        const sent = await this.runCheckoutRecoveryService.execute();
        if (sent) this.logger.log(`checkout reminders sent · ${sent}`);
      } catch (error) {
        this.logger.error(`checkout-recovery failed · ${(error as Error).message}`);
      }
    });
  }
}
