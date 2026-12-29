import { Types } from 'mongoose';
import { ulid } from 'ulid';
import {
  SCID_LEGACY_NAMESPACES,
  SCID_NAMESPACE,
  SCID_PROTOCOL,
  ScidType,
} from 'src/shared/constants/scid-constants';

const SCID_PREFIX = `${SCID_PROTOCOL}${SCID_NAMESPACE}/`;
const SCID_NAMESPACES = [SCID_NAMESPACE, ...SCID_LEGACY_NAMESPACES].join('|');
const SCID_REGEX = new RegExp(
  `^${SCID_PROTOCOL}(?:${SCID_NAMESPACES})/([A-Z][A-Za-z]+)/([0-9A-HJKMNP-TV-Z]{26})$`,
);

export interface DecodedScid {
  type: ScidType;
  ulid: string;
}

export const createScid = (type: ScidType): string => `${SCID_PREFIX}${type}/${ulid()}`;

export const isValidScid = (value: unknown): value is string =>
  typeof value === 'string' && SCID_REGEX.test(value);

export function decodeScid(value: string): DecodedScid | null {
  const match = SCID_REGEX.exec(value);
  if (!match) return null;
  return { type: match[1] as ScidType, ulid: match[2] };
}

export function resolveIdQuery(id: string): { scid: string } | { _id: Types.ObjectId } | null {
  if (isValidScid(id)) return { scid: id };
  if (Types.ObjectId.isValid(id)) return { _id: new Types.ObjectId(id) };
  return null;
}
