import { FindPlatformInstructorsService, SetCourseInstructorsService } from 'src/domains/courses/instructors/services';
import type { FindExamsService, GetExamStatsService } from 'src/domains/exams/exams/services';
import type { FindPaperOverviewService } from 'src/domains/exams/paper/services';
import type { GetPlatformAnalyticsPeriodService } from 'src/domains/events/events/services';
import type { GetPlatformHealthService } from 'src/domains/intelligence/platform-health/services';
import type {
  FindPlatformInsightsService,
  GeneratePlatformInsightService,
} from 'src/domains/intelligence/platform-insights/services';
import type {
  FindPlatformAccountNamesService,
  ListPlatformStudentsService,
  SetStudentStatusService,
  SummarizePlatformStudentsService,
} from 'src/domains/accounts/platform-accounts/services';
import type { FindPlatformCouponsService, SaveCouponService } from 'src/domains/commerce/coupons/services';
import type { CreateBlogPostService, FindBlogPostsService } from 'src/domains/blog/blog/services';
import type { FindPlatformOffersService } from 'src/domains/commerce/offers/services';
import type {
  FindAbandonedCheckoutsService,
  FindAtRiskStudentsService,
  RetentionSettingsService,
  SendStudentNudgesService,
} from 'src/domains/retention/services';
import type {
  FindPlatformOrderService,
  ListPlatformOrdersService,
  ReviewOrderService,
  SummarizePlatformOrdersService,
} from 'src/domains/commerce/orders/services';
import type {
  CreateJoinCodeService,
  FindJoinCodesService,
  FindStudentGroupService,
  FindStudentGroupsService,
} from 'src/domains/courses/access/services';
import type { FindPlatformCertificatesService } from 'src/domains/courses/certificates/services';
import type {
  CreateCourseService,
  FindPlatformCourseService,
  FindPlatformCoursesService,
  GetCourseOutlineService,
  PublishCourseService,
} from 'src/domains/courses/courses/services';
import type {
  FindPlatformMediaService,
  GetPlatformMediaUsageService,
} from 'src/domains/media/media/services';
import type {
  FindPlatformMenuService,
  FindPlatformMenusService,
} from 'src/domains/navigation/menus/services';
import type { ListPlatformThemesService } from 'src/domains/themes/platform-themes/services';

export interface ToolServices {
  findPlatformCourses: FindPlatformCoursesService;
  findPlatformCourse: FindPlatformCourseService;
  getCourseOutline: GetCourseOutlineService;
  createCourse: CreateCourseService;
  findPlatformInstructors: FindPlatformInstructorsService;
  setCourseInstructors: SetCourseInstructorsService;
  publishCourse: PublishCourseService;

  listPlatformStudents: ListPlatformStudentsService;
  summarizePlatformStudents: SummarizePlatformStudentsService;
  setStudentStatus: SetStudentStatusService;

  findStudentGroups: FindStudentGroupsService;
  findStudentGroup: FindStudentGroupService;
  findJoinCodes: FindJoinCodesService;
  createJoinCode: CreateJoinCodeService;

  listPlatformOrders: ListPlatformOrdersService;
  findPlatformOrder: FindPlatformOrderService;
  summarizePlatformOrders: SummarizePlatformOrdersService;
  reviewOrder: ReviewOrderService;

  getPlatformAnalyticsPeriod: GetPlatformAnalyticsPeriodService;
  getPlatformHealth: GetPlatformHealthService;
  findPlatformInsights: FindPlatformInsightsService;
  generatePlatformInsight: GeneratePlatformInsightService;

  findPlatformOffers: FindPlatformOffersService;
  findPlatformCertificates: FindPlatformCertificatesService;

  findPlatformMedia: FindPlatformMediaService;
  getPlatformMediaUsage: GetPlatformMediaUsageService;

  findPlatformMenus: FindPlatformMenusService;
  findPlatformMenu: FindPlatformMenuService;

  listPlatformThemes: ListPlatformThemesService;
  findPlatformCoupons: FindPlatformCouponsService;
  saveCoupon: SaveCouponService;
  findBlogPosts: FindBlogPostsService;
  createBlogPost: CreateBlogPostService;
  findAtRiskStudents: FindAtRiskStudentsService;
  findAbandonedCheckouts: FindAbandonedCheckoutsService;
  sendStudentNudges: SendStudentNudgesService;
  retentionSettings: RetentionSettingsService;
  findExams: FindExamsService;
  getExamStats: GetExamStatsService;
  findPaperOverview: FindPaperOverviewService;
  findPlatformAccountNames: FindPlatformAccountNamesService;
}
