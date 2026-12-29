import { ManualProofDocument } from 'src/domains/commerce/orders/schemas/manual-proof.schema';
import { OrderDocument } from 'src/domains/commerce/orders/schemas/order.schema';
import { effectiveStatus } from 'src/domains/commerce/orders/utils/order-status.util';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { ApiManualProof, ApiOrder, ApiOrderMethod, ApiOrderStudent } from './order.model';

type ProofLike = Pick<ManualProofDocument, 'senderNumber' | 'reference' | 'amountMinor' | 'note' | 'status' | 'reviewedAt'> & {
  receipt?: string | null;
  _id: unknown;
  createdAt?: Date;
};

export function toApiProof(proof: ProofLike): ApiManualProof {
  return {
    _id: String(proof._id),
    senderNumber: proof.senderNumber,
    reference: proof.reference ?? null,
    amountMinor: proof.amountMinor ?? null,
    note: proof.note ?? null,
    status: proof.status,
    createdAt: proof.createdAt ?? new Date(0),
    reviewedAt: proof.reviewedAt ?? null,
    receipt: proof.receipt ?? null,
  };
}

export function toApiMethod(order: Pick<OrderDocument, 'provider'>): ApiOrderMethod {
  const provider = getProvider(order.provider);
  return {
    provider: provider.key,
    kind: provider.kind,
    name: provider.name,
    brandColor: provider.brand.color,
    brandMark: provider.brand.mark,
    logo: provider.logo,
  };
}

export function toApiOrder(
  order: OrderDocument,
  extra: { student?: ApiOrderStudent | null; proof?: ProofLike | null } = {},
): ApiOrder {
  return {
    _id: String(order._id),
    scid: order.scid,
    code: order.code,
    status: effectiveStatus(order),
    snapshot: {
      title: order.snapshot.title,
      scope: order.snapshot.scope,
      courseTitle: order.snapshot.courseTitle ?? null,
      courseTitles: order.snapshot.courseTitles ?? [],
      durationDays: order.snapshot.durationDays ?? null,
      amountMinor: order.snapshot.amountMinor,
      currency: order.snapshot.currency,
      couponCode: order.snapshot.couponCode ?? null,
      discountMinor: order.snapshot.discountMinor ?? 0,
      listPriceMinor: order.snapshot.listPriceMinor ?? null,
    },
    method: toApiMethod(order),
    student: extra.student ?? null,
    proof: extra.proof ? toApiProof(extra.proof) : null,
    expiresAt: order.expiresAt,
    paidAt: order.paidAt ?? null,
    rejectionReason: order.rejectionReason ?? null,
    refundReason: order.refundReason ?? null,
    createdAt: order.createdAt ?? new Date(0),
  };
}

export interface OrderRow extends OrderDocument {
  student: { _id: unknown; displayName: string | null; phone: string | null; accountDoc: { fullname: string; email: string | null } };
  proof?: ProofLike | null;
}

export function toApiOrderRow(row: OrderRow): ApiOrder {
  return toApiOrder(row, {
    student: {
      _id: String(row.student._id),
      name: row.student.displayName || row.student.accountDoc.fullname,
      email: row.student.accountDoc.email ?? null,
      phone: row.student.phone ?? null,
    },
    proof: row.proof ?? null,
  });
}
