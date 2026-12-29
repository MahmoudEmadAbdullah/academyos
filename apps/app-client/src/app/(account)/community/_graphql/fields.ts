export const COMMUNITY_MEMBER_FIELDS = `
  _id name avatarUrl staff headline
  platform { name url }
  stats { posts answers accepted }
  counts { followers following }
`;

export const COMMUNITY_OWN_FIELDS = `
  status reasonCode canAppeal
  revision { state reasonCode title body }
`;

export const COMMUNITY_CARD_FIELDS = `
  _id kind title excerpt locale solved pinned locked featureStatus createdAt lastActivityAt
  category { key name { ar en } }
  tags { key name { ar en } }
  author { ${COMMUNITY_MEMBER_FIELDS} }
  counts { answers score views up down followers }
  own { ${COMMUNITY_OWN_FIELDS} }
`;

export const COMMUNITY_ANSWER_FIELDS = `
  _id body accepted official mine myVote createdAt editedAt
  author { ${COMMUNITY_MEMBER_FIELDS} }
  counts { up down score comments }
  own { ${COMMUNITY_OWN_FIELDS} }
  comments { _id body mine createdAt author { ${COMMUNITY_MEMBER_FIELDS} } own { ${COMMUNITY_OWN_FIELDS} } }
`;
