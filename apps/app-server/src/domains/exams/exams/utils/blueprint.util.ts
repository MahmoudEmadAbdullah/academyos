import { Types } from 'mongoose';

export function blueprintBanks(
  blueprint:
    | { bank?: Types.ObjectId | null; banks?: Types.ObjectId[] | null }
    | null
    | undefined,
): Types.ObjectId[] {
  if (blueprint?.banks?.length) return blueprint.banks;
  return blueprint?.bank ? [blueprint.bank] : [];
}
