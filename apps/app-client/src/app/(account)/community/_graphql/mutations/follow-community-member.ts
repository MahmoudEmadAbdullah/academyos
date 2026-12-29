const FOLLOW_COMMUNITY_MEMBER = `
  mutation FollowCommunityMember($member: ID!, $follow: Boolean!) {
    followCommunityMember(member: $member, follow: $follow) { following followers }
  }
`;

export default FOLLOW_COMMUNITY_MEMBER;
