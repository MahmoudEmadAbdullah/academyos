const SIMILAR_COMMUNITY_POSTS = `
  query SimilarCommunityPosts($text: String!) {
    similarCommunityPosts(text: $text) {
      items { _id title answers solved }
    }
  }
`;

export default SIMILAR_COMMUNITY_POSTS;
