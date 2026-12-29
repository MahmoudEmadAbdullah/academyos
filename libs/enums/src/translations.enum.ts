export enum TranslationResourceType {
  SECTION = 'section',
  PAGE = 'page',
  COURSE = 'course',
  COURSE_SECTION = 'course_section',
  LESSON = 'lesson',
  OFFER = 'offer',
  MENU = 'menu',
  LEGAL_PAGE = 'legal_page',
  BLOG_POST = 'blog_post',
  BLOG_CATEGORY = 'blog_category',
  INSTRUCTOR = 'instructor',
  COURSE_CATEGORY = 'course_category',
}

export enum TranslationSource {
  HUMAN = 'human',
  AI = 'ai',
}

export enum TranslationFieldState {
  MISSING = 'missing',
  OUTDATED = 'outdated',
  DRAFT = 'draft',
  DONE = 'done',
  THEME = 'theme',
}

export enum TranslationKind {
  PAGE = 'page',
  COURSE = 'course',
  OFFER = 'offer',
  MENU = 'menu',
  LEGAL = 'legal',
  BLOG = 'blog',
  INSTRUCTOR = 'instructor',
  CATEGORY = 'category',
}
