import type { Country, Currency } from "@academyos/frontend-shared/lib/types/metadata";
import type {
  CourseAccess as CourseAccessEnum,
  CourseItemType as CourseItemTypeEnum,
  CourseStatus as CourseStatusEnum,
  EntitlementScope as EntitlementScopeEnum,
  EnumKey,
  EnumValue,
  LessonKind as LessonKindEnum,
  MediaKind as MediaKindEnum,
  MediaStatus as MediaStatusEnum,
  PlatformAccountStatus as PlatformAccountStatusEnum,
  PlatformAction as PlatformActionEnum,
  PlatformStatus as PlatformStatusEnum,
  StreamStatus,
  ThemePageKind,
  ThemePageState as ThemePageStateEnum,
  WidgetZone as WidgetZoneEnum,
} from "@academyos/enums";

export type PlatformStatus = EnumKey<typeof PlatformStatusEnum>;

export type MediaKind = EnumKey<typeof MediaKindEnum>;
export type MediaStatus = EnumKey<typeof MediaStatusEnum>;

export type Media = {
  _id: string;
  scid: string;
  file: string;
  fileUrl?: string | null;
  previewUrl?: string | null;
  stream?: { status: EnumKey<typeof StreamStatus> } | null;
  kind: MediaKind;
  status: MediaStatus;
  title?: string | null;
  alt?: string | null;
  description?: string | null;
  width?: number | null;
  height?: number | null;
  durationSec?: number | null;
  sizeInBytes?: number | null;
  mimetype?: string | null;
  createdAt?: string | null;
};

export type MediaUsage = {
  files: number;
  usedBytes: number;
  quotaBytes: number | null;
  uploadsEnabled: boolean;
};

export type PlatformSettings = {
  country?: Country | null;
  currency?: Currency | null;
};

export type Platform = {
  _id: string;
  scid: string;
  name: string;
  description?: string | null;
  subdomain: string;
  url: string;
  status: PlatformStatus;
  owner: string;
  logo?: Media | null;
  settings?: PlatformSettings | null;
  subdomainChangedAt?: string | null;
  theme?: PlatformThemeSummary | null;
  stats?: PlatformStats | null;
  createdAt?: string | null;
};

export type PlatformStats = {
  students: number;
  courses: number;
  revenue30dMinor: number | null;
};

export type PlatformThemeSummary = {
  themeName: string | null;
  lastPublishedAt: string | null;
};

export type SubdomainCheck = {
  success: boolean;
  message: string;
  subdomain: string;
  available: boolean;
};

export type CreatePlatformInput = {
  name: string;
  subdomain: string;
  description?: string;
  country?: string;
  currency?: string;
  locale?: string;
};

export type Language = {
  _id: string;
  code: string;
  title: string;
  nativeName: string;
  rtl: boolean;
  active: boolean;
  displayOrder: number;
};

export type PlatformAction =
  EnumKey<typeof PlatformActionEnum>;

export type PlatformAccess = {
  roleId: string;
  roleKey?: string | null;
  roleTitle: string;
  isOwner: boolean;
  actions: PlatformAction[];
  scopedCourses?: string[] | null;
};

export type PlatformLanguage = {
  _id: string;
  scid: string;
  locale: string;
  isDefault: boolean;
  published: boolean;
  language: Language;
};

export type MediaUploadTicket = {
  success: boolean;
  message: string;
  uploadUrl: string;
  expiresInSec: number;
  media: Media;
};

export type UpdatePlatformInput = {
  name?: string;
  description?: string;
  country?: string;
  currency?: string;
};

export type PlatformDomain = {
  _id: string;
  scid: string;
  domain: string;
  primary: boolean;
  enabled: boolean;
  verified: boolean;
  verifiedAt?: string | null;
  ssl: boolean;
  www: boolean;
  verificationRecordName: string;
  verificationCode: string;
  createdAt?: string | null;
};

export type WidgetField = {
  type:
    | "text"
    | "textarea"
    | "url"
    | "color"
    | "media"
    | "number"
    | "boolean"
    | "select"
    | "courses"
    | "menu"
    | "payment-methods"
    | "plans"
    | "offers"
    | "blog-posts"
    | "blog-category"
    | "instructors"
    | "categories"
    | "course-category"
    | "schedule";
  label: string;
  help?: string;
  showWhen?: { field: string; equals?: string; not?: string };
  emptyLabel?: string;
  max?: number;
  accept?: "IMAGE" | "VIDEO";
  ltr?: boolean;
  required?: boolean;
  options?: (string | number)[];
  optionLabels?: Record<string, string>;
  default?: unknown;
};

export type BlockSchema = {
  name?: string;
  settingsSchema: Record<string, WidgetField>;
};

export type ThemeWidget = {
  key: string;
  name: string;
  icon?: string | null;
  settingsSchema: Record<string, WidgetField>;
  blockSchemas: Record<string, BlockSchema>;
  maxInstances?: number | null;
  zones: WidgetZone[];
};

export type WidgetZone = EnumValue<typeof WidgetZoneEnum>;

export type ThemeVersionSummary = {
  _id: string;
  version: number;
  semver: string;
  layoutKey: string;
  layoutVersion: string;
  designTokens: Record<string, unknown>;
};

export type Theme = {
  _id: string;
  scid: string;
  key: string;
  name: string;
  description?: string | null;
  previewUrl?: string | null;
  nameEn?: string | null;
  descriptionEn?: string | null;
  previewUrlEn?: string | null;
  isDefault: boolean;
  installsCount: number;
  ratingAverage: number;
  ratingCount: number;
  latestVersion?: ThemeVersionSummary | null;
};

export type PlatformTheme = {
  _id: string;
  scid: string;
  theme: string;
  themeVersion: string;
  name: string;
  layoutKey: string;
  layoutVersion: string;
  designTokens: Record<string, unknown>;
  settings: Record<string, unknown>;
  isActive: boolean;
  lastPublishedAt?: string | null;
  createdAt?: string;
};

export type InstalledTheme = {
  _id: string;
  scid: string;
  name: string;
  isActive: boolean;
  named: boolean;
  hasDraft: boolean;
  createdAt: string;
  lastPublishedAt?: string | null;

  themeKey: string;
  themeName: string;
  previewUrl?: string | null;
  themeNameEn?: string | null;
  previewUrlEn?: string | null;

  version: number;
  semver: string;
  latestSemver?: string | null;
};

export type ThemeUpdate = {
  available: boolean;
  currentVersion: number;
  latestVersion?: number | null;
};

export type PageBlock = {
  id: string;
  type: string;
  settings: Record<string, unknown>;
};

export type PageSection = {
  id: string;
  widget: string;
  visible: boolean;
  settings: Record<string, unknown>;
  blocks: PageBlock[];
};

export type ThemePageState = EnumKey<typeof ThemePageStateEnum>;

export type ThemePage = {
  _id: string;
  scid: string;
  key: string;
  title: string;
  slug: string;
  state: ThemePageState;
  isSystem: boolean;
  kind: EnumValue<typeof ThemePageKind>;
  allowAdd: boolean;
  allowRemove: boolean;
  allowReorder: boolean;
  sections: PageSection[];
};

export type ThemeEditorState = {
  platformTheme: { isActive: boolean; name: string };
  groupsOrder: string[];
  widgetCatalog: ThemeWidget[];
  settingsSchema: Record<string, Record<string, WidgetField>>;
  designTokens: Record<string, unknown>;
  settings: Record<string, unknown>;
  hasUnpublishedChanges: boolean;
  pages: ThemePage[];
};

export type DroppedSection = {
  page: string;
  widget: string;
  reason: string;
};

export type UpgradeResult = {
  success: boolean;
  message: string;
  fromVersion: number;
  toVersion: number;
  keptSections: number;
  dropped: DroppedSection[];
};

export type PreviewLink = {
  url: string;
  token: string;
  expiresInSec: number;
};

export type PlatformAccountStatus = EnumKey<typeof PlatformAccountStatusEnum>;

export type PlatformStudent = {
  _id: string;
  scid: string;
  fullname: string;
  displayName?: string | null;
  email?: string | null;
  phone?: string | null;
  status: PlatformAccountStatus;
  joinedAt: string;
  lastSeenAt?: string | null;
  blocked: boolean;
};

export type CourseStatus = EnumKey<typeof CourseStatusEnum>;
export type CourseAccess = EnumKey<typeof CourseAccessEnum>;
export type LessonKind = EnumKey<typeof LessonKindEnum>;
export type CourseItemType = EnumKey<typeof CourseItemTypeEnum>;

export type CourseStats = {
  lessons: number;
  readyLessons: number;
  durationSec: number;
};

export type Course = {
  _id: string;
  scid: string;
  title: string;
  slug: string;
  description?: string | null;
  cover?: string | null;
  coverUrl?: string | null;
  status: CourseStatus;
  access?: CourseAccess | null;
  certificate: boolean;
  position: number;
  publishedAt?: string | null;
  stats?: CourseStats | null;
  instructors?: string[];
  categories?: string[];
  updatedAt?: string | null;
};

export type CourseSection = {
  _id: string;
  scid: string;
  parent?: string | null;
  title: string;
  position: number;
};

export type Lesson = {
  _id: string;
  scid: string;
  section?: string | null;
  title: string;
  kind: LessonKind;
  media?: string | null;
  body?: string | null;
  attachments: LessonAttachment[];
  durationSec?: number | null;
  preview: boolean;
  position: number;
  ready: boolean;
  checkpoints: LessonCheckpoint[];
};

export type LessonAttachment = { _id: string; media: string; title: string };

export type LessonCheckpoint = {
  _id: string;
  atSec: number;
  question: string;
  options: string[];
  correct: number;
};

export type CheckpointChoice = { option: number; text: string; correct: boolean; at: string };

export type CheckpointStudentAnswer = {
  checkpoint: string;
  attempts: number;
  passed: boolean;
  passedAt?: string | null;
  choices: CheckpointChoice[];
};

export type CheckpointStudentRow = {
  student: { _id: string; name: string; phone?: string | null };
  answers: CheckpointStudentAnswer[];
  lastActivityAt?: string | null;
};

export type CourseOutline = {
  course: Course;
  sections: CourseSection[];
  lessons: Lesson[];
};

export type EntitlementScope = EnumKey<typeof EntitlementScopeEnum>;
export type EntitlementSource = "GRANT" | "PURCHASE";

export type StudentGroup = {
  _id: string;
  scid: string;
  name: string;
  color?: string | null;
  stats?: { members: number; grants: number; activeCodes: number } | null;
  createdAt?: string | null;
};

export type Entitlement = {
  _id: string;
  scid: string;
  scope: EntitlementScope;
  course?: { _id: string; title: string; slug: string } | null;
  courses?: { _id: string; title: string; slug: string }[];
  source: EntitlementSource;
  student?: string | null;
  group?: string | null;
  startsAt: string;
  endsAt?: string | null;
};

export type JoinCode = {
  _id: string;
  scid: string;
  code: string;
  maxUses: number;
  uses: number;
  expiresAt: string;
  disabled: boolean;
  active: boolean;
};

export type StudentCourseProgress = {
  course: string;
  title: string;
  slug: string;
  certificate: boolean;
  completion: { total: number; completed: number; ratio: number; finished: boolean };
  lastActivityAt: string | null;
};
