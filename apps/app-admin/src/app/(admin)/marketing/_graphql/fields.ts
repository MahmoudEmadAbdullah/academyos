export const METRICS = `
  clicks visitors signups platforms activated customers firstRevenueMinor laterRevenueMinor matured costMinor
  signupRate platformRate activationRate customerRate cplMinor cacMinor roas roasToDate lowSample maturity
`;

export const REPORT = `
  from to previousFrom previousTo windowDays model lastOnly internalUsers
  totals { ${METRICS} }
  previous { ${METRICS} }
  daily { day signups attributed customers }
  dimensions { dimension truncated rows { key label detail registered metrics { ${METRICS} } } }
  journeys { first { source campaign } last { source campaign } signups customers }
`;

export const HISTORY = `history { at by field from to }`;
export const REF = `_id name code`;

export const CAMPAIGN = `_id code name goal startsOn endsOn budgetMinor status linksCount createdAt metrics { ${METRICS} } ${HISTORY}`;

export const ITEM = `_id shelf code name kind category description thumbnail status createdAt metrics { ${METRICS} }`;

export const LINK = `
  _id slug shortUrl title source medium destination status expiresAt tags note createdAt
  campaign { ${REF} } content { ${REF} } audience { ${REF} }
  metrics { ${METRICS} } ${HISTORY}
`;

export const COST = `_id campaign link from to amountMinor note createdBy createdAt voidedAt voidedBy original { amount currency rate }`;

export const SIGNUP = `
  registeredAt method client landing referrerHost adIds heardFrom segment students subject referral platforms firstPaidAt cashMinor
  user { _id fullname email phone }
  last { source medium campaign content term }
  first { source medium campaign content term }
  campaign { ${REF} } firstCampaign { ${REF} } link { ${REF} } content { ${REF} } audience { ${REF} }
  page { kind slug cta }
`;
