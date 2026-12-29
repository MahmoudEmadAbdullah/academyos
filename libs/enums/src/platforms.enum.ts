export enum PlatformStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

export enum PlatformRoleKey {
  OWNER = 'OWNER',
}

export enum PlatformPermissionStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  REMOVED = 'removed',
}

export enum PlatformInvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  REVOKED = 'revoked',
  EXPIRED = 'expired',
}

export enum InvitationChannel {
  EMAIL = 'email',
  PHONE = 'phone',
}

export enum InvitationKind {
  LINK = 'link',
  CODE = 'code',
}

export enum PlatformAction {
  PLATFORM_SETTINGS_READ = 'platform_settings.read',
  PLATFORM_SETTINGS_WRITE = 'platform_settings.write',
  PLATFORM_DOMAINS_READ = 'platform_domains.read',
  PLATFORM_DOMAINS_WRITE = 'platform_domains.write',
  PLATFORM_LANGUAGES_READ = 'platform_languages.read',
  PLATFORM_LANGUAGES_WRITE = 'platform_languages.write',
  PLATFORM_MEDIA_READ = 'platform_media.read',
  PLATFORM_MEDIA_WRITE = 'platform_media.write',
  PLATFORM_THEME_READ = 'platform_theme.read',
  PLATFORM_THEME_WRITE = 'platform_theme.write',
  PLATFORM_MEMBERS_READ = 'platform_members.read',
  PLATFORM_MEMBERS_WRITE = 'platform_members.write',
  PLATFORM_STUDENTS_READ = 'platform_students.read',
  PLATFORM_STUDENTS_WRITE = 'platform_students.write',
  PLATFORM_COURSES_READ = 'platform_courses.read',
  PLATFORM_COURSES_WRITE = 'platform_courses.write',
  PLATFORM_PAYMENTS_READ = 'platform_payments.read',
  PLATFORM_PAYMENTS_WRITE = 'platform_payments.write',
  PLATFORM_PAYMENTS_REVIEW = 'platform_payments.review',
  PLATFORM_ANALYTICS_READ = 'platform_analytics.read',

  PLATFORM_EXAMS_READ = 'platform_exams.read',
  PLATFORM_EXAMS_WRITE = 'platform_exams.write',
  PLATFORM_EXAMS_GRADE = 'platform_exams.grade',
  PLATFORM_EXAMS_SCAN = 'platform_exams.scan',
  PLATFORM_EXAMS_RESULTS = 'platform_exams.results',
  PLATFORM_GUARDIAN_LINKS = 'platform_guardians.links',
  PLATFORM_GUARDIAN_REPORTS = 'platform_guardians.reports',
  PLATFORM_OFFERS_READ = 'platform_offers.read',
  PLATFORM_OFFERS_WRITE = 'platform_offers.write',
  PLATFORM_REVIEWS_READ = 'platform_reviews.read',
  PLATFORM_REVIEWS_MODERATE = 'platform_reviews.moderate',
  PLATFORM_SCHEDULE_READ = 'platform_schedule.read',
  PLATFORM_SCHEDULE_WRITE = 'platform_schedule.write',
  PLATFORM_SCHEDULE_MANAGE = 'platform_schedule.manage',
  PLATFORM_ATTENDANCE_READ = 'platform_attendance.read',
  PLATFORM_ATTENDANCE_EDIT = 'platform_attendance.edit',
  PLATFORM_LEGAL_READ = 'platform_legal.read',
  PLATFORM_LEGAL_WRITE = 'platform_legal.write',
  PLATFORM_WHATSAPP_READ = 'platform_whatsapp.read',
  PLATFORM_WHATSAPP_WRITE = 'platform_whatsapp.write',
  PLATFORM_COMMUNITY_READ = 'platform_community.read',
  PLATFORM_COMMUNITY_WRITE = 'platform_community.write',
  PLATFORM_BLOG_READ = 'platform_blog.read',
  PLATFORM_BLOG_WRITE = 'platform_blog.write',
  PLATFORM_BLOG_PUBLISH = 'platform_blog.publish',
  PLATFORM_TUITION_COLLECT = 'platform_tuition.collect',
  PLATFORM_TUITION_MANAGE = 'platform_tuition.manage',
}

export enum CenterFeature {
  ATTENDANCE = 'attendance',
  GUARDIANS = 'guardians',
}
