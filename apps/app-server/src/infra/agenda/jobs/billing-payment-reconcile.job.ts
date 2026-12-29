import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { ReconcilePaymentsService } from 'src/domains/billing/payments/services';
import { AnnouncePaymentService } from 'src/domains/webhook/billing-payments/services';

@Injectable()
export class BillingPaymentReconcileJob {
  static readonly jobName = 'billing-payment-reconcile';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(BillingPaymentReconcileJob.name);

  constructor(
    private readonly reconcilePaymentsService: ReconcilePaymentsService,
    private readonly announcePaymentService: AnnouncePaymentService,
  ) {}

  define(agenda: Agenda): void {
    agenda.define(BillingPaymentReconcileJob.jobName, { lockLifetime: BillingPaymentReconcileJob.lockLifetime }, async () => {
      try {
        const { applied, expired } = await this.reconcilePaymentsService.execute();
        for (const result of applied) {
          if (result.fulfilled) await this.announcePaymentService.execute(result.fulfilled);
        }
        if (applied.length || expired) this.logger.log(`billing payments reconciled · paid ${applied.length} · expired ${expired}`);
      } catch (error) {
        this.logger.error(`billing-payment-reconcile failed · ${(error as Error).message}`);
      }
    });
  }
}
