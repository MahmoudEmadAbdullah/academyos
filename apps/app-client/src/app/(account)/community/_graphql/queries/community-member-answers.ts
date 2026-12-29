const COMMUNITY_MEMBER_ANSWERS = `
  query CommunityMemberAnswers($member: ID!, $page: Int) {
    communityMemberAnswers(member: $member, page: $page) {
      hasMore
      items { _id excerpt accepted official score createdAt post { _id title } }
    }
  }
`;

export default COMMUNITY_MEMBER_ANSWERS;
