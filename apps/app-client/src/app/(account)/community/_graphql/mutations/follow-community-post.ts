const FOLLOW_COMMUNITY_POST = `
  mutation FollowCommunityPost($post: ID!, $follow: Boolean!) {
    followCommunityPost(post: $post, follow: $follow) { following }
  }
`;

export default FOLLOW_COMMUNITY_POST;
