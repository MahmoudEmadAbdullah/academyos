import { Types } from 'mongoose';

export function refId(ref: unknown): string | null {
  if (!ref) return null;
  if (ref instanceof Types.ObjectId) return ref.toHexString();
  const inner = (ref as { _id?: unknown })._id;
  if (inner instanceof Types.ObjectId) return inner.toHexString();
  return typeof ref === 'string' ? ref : null;
}
