import { BadRequestException } from '@nestjs/common';
import { UPLOAD_POLICIES } from 'src/domains/cdn/storage/policies/upload-policies';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { OrderDocument } from '../schemas/order.schema';
import { effectiveStatus } from './order-status.util';
import { OrderStatus, PaymentProviderKind, UploadPurpose } from '@academyos/enums';

export function assertAcceptsProof(order: OrderDocument): void {
  if (getProvider(order.provider).kind !== PaymentProviderKind.MANUAL) {
    throw new BadRequestException('هذا الطلب يُدفع عبر الإنترنت ولا يحتاج إلى إثبات تحويل');
  }

  const status = effectiveStatus(order);
  if (status === OrderStatus.EXPIRED) throw new BadRequestException('الطلب انتهى — اعمل طلب جديد');
  if (status === OrderStatus.AWAITING_REVIEW) throw new BadRequestException('فيه إثبات مستني المراجعة بالفعل');
  if (status !== OrderStatus.PENDING && status !== OrderStatus.REJECTED) {
    throw new BadRequestException('هذا الطلب لا يقبل إثبات تحويل');
  }
}

export function paymentProofPrefix(platformId: string, orderId: string): string {
  const policy = UPLOAD_POLICIES[UploadPurpose.PAYMENT_PROOF];
  return `${policy.visibility(policy.kinds[0])}/${policy.directory({ platform: platformId, owner: orderId })}/`;
}
