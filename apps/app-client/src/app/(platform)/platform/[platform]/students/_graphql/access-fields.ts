export const GROUP_FIELDS = `
  _id
  scid
  name
  color
  stats { members grants activeCodes }
`;

export const ENTITLEMENT_FIELDS = `
  _id
  scid
  scope
  course { _id title slug }
  courses { _id title slug }
  source
  student
  group
  startsAt
  endsAt
`;

export const JOIN_CODE_FIELDS = `
  _id
  scid
  code
  maxUses
  uses
  expiresAt
  disabled
  active
`;
