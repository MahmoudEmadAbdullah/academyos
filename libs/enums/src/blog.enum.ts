export enum BlogPostState {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  PUBLISHED = 'published',
}

export enum BlogErrorCode {
  SLUG_TAKEN = 'BLOG_SLUG_TAKEN',
  DRAFT_CONFLICT = 'BLOG_DRAFT_CONFLICT',
  CATEGORY_NOT_EMPTY = 'BLOG_CATEGORY_NOT_EMPTY',
}
