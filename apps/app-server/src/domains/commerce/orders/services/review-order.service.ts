import { BadRequestException, Injectable } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ManualProof, ManualProofDocument } from '../schemas/manual-proof.schema';
import { OrderDocument } from '../schemas/order.schema';
import { FindPlatformOrderService } from './find-platform-order.service';
import { FulfillOrderService } from './fulfill-order.service';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { OrderEvents } from 'src/domains/events/events/emitters';
import { ORDER_PAGE_PATH } from '@academyos/constants';
import { OrderStatus, ProofStatus } from '@academyos/enums';

@Injectable()
export class ReviewOrderService {
  constructor(
    @InjectModel(ManualProof.name) private readonly proofModel: Model<ManualProofDocument>,
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly fulfillOrderService: FulfillOrderService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly orderEvents: OrderEvents,
    private readonly notifyService: NotifyService,
  ) {}

  async approve(platformId: string, orderId: string, userId: string): Promise<OrderDocument> {
    const order = await this.pendingReview(platformId, orderId);
    const by = new Types.ObjectId(userId);

    await this.decideLatestProof(order, ProofStatus.APPROVED, by);
    const paid = await this.fulfillOrderService.execute(order._id as Types.ObjectId, { kind: 'approved', by });
    return paid ?? this.findPlatformOrderService.execute(platformId, orderId);
  }

  async reject(platformId: string, orderId: string, userId: string, reason: string): Promise<OrderDocument> {
    const why = reason.trim();
    if (!why) throw new BadRequestException('يُرجى كتابة سبب الرفض — سيراه الطالب');

    const order = await this.pendingReview(platformId, orderId);
    const by = new Types.ObjectId(userId);

    await this.decideLatestProof(order, ProofStatus.REJECTED, by);
    order.status = OrderStatus.REJECTED;
    order.rejectionReason = why;
    order.events.push({ at: new Date(), kind: 'rejected', note: why, by });
    const saved = await order.save();
    this.orderEvents.rejected(saved, by);
    this.notifyService.studentOrderRejected(saved, why, saved.events[saved.events.length - 1].at);

    void this.sendStudentNoticeService.execute({
      platform: saved.platform,
      platformAccount: saved.platformAccount,
      copy: (locale) => {
        const path = `${ORDER_PAGE_PATH}/${encodeURIComponent(saved.code)}`;
        return locale === 'en'
          ? {
              subject: 'Your transfer needs your attention',
              title: 'The transfer was not accepted',
              lines: [
                `Your order ${saved.code} (${saved.snapshot.title}) was not activated.`,
                `Reason: ${why}`,
                'You can send another transfer proof from the order page.',
              ],
              action: { label: 'Open the order', path },
            }
          : {
              subject: 'تحويلك يحتاج إلى مراجعة منك',
              title: 'لم يُقبل التحويل',
              lines: [`لم يُفعَّل طلبك ${saved.code} (${saved.snapshot.title}).`, `السبب: ${why}`, 'يمكنك إرسال إثبات تحويل آخر من صفحة الطلب.'],
              action: { label: 'افتح الطلب', path },
            };
      },
    });

    return saved;
  }

  private async pendingReview(platformId: string, orderId: string): Promise<OrderDocument> {
    const order = await this.findPlatformOrderService.execute(platformId, orderId);
    if (order.status !== OrderStatus.AWAITING_REVIEW) throw new BadRequestException('هذا الطلب ليس بانتظار المراجعة');
    return order;
  }

  private async decideLatestProof(order: OrderDocument, status: ProofStatus, by: Types.ObjectId): Promise<void> {
    await this.proofModel.findOneAndUpdate(
      { order: order._id, status: ProofStatus.PENDING },
      { $set: { status, reviewedBy: by, reviewedAt: new Date() } },
      { sort: { createdAt: -1 } },
    );
  }
}
