import { FindPlatformInstructorsService, SetCourseInstructorsService } from 'src/domains/courses/instructors/services';
import { Injectable } from '@nestjs/common';
import { FindExamsService, GetExamStatsService } from 'src/domains/exams/exams/services';
import { FindPaperOverviewService } from 'src/domains/exams/paper/services';
import { GetPlatformAnalyticsPeriodService } from 'src/domains/events/events/services';
import { GetPlatformHealthService } from 'src/domains/intelligence/platform-health/services';
import {
  FindPlatformInsightsService,
  GeneratePlatformInsightService,
} from 'src/domains/intelligence/platform-insights/services';
import {
  FindPlatformAccountNamesService,
  ListPlatformStudentsService,
  SetStudentStatusService,
  SummarizePlatformStudentsService,
} from 'src/domains/accounts/platform-accounts/services';
import { FindPlatformCouponsService, SaveCouponService } from 'src/domains/commerce/coupons/services';
import { CreateBlogPostService, FindBlogPostsService } from 'src/domains/blog/blog/services';
import { FindPlatformOffersService } from 'src/domains/commerce/offers/services';
import {
  FindAbandonedCheckoutsService,
  FindAtRiskStudentsService,
  RetentionSettingsService,
  SendStudentNudgesService,
} from 'src/domains/retention/services';
import {
  FindPlatformOrderService,
  ListPlatformOrdersService,
  ReviewOrderService,
  SummarizePlatformOrdersService,
} from 'src/domains/commerce/orders/services';
import {
  CreateJoinCodeService,
  FindJoinCodesService,
  FindStudentGroupService,
  FindStudentGroupsService,
} from 'src/domains/courses/access/services';
import { FindPlatformCertificatesService } from 'src/domains/courses/certificates/services';
import {
  CreateCourseService,
  FindPlatformCourseService,
  FindPlatformCoursesService,
  GetCourseOutlineService,
  PublishCourseService,
} from 'src/domains/courses/courses/services';
import {
  FindPlatformMediaService,
  GetPlatformMediaUsageService,
} from 'src/domains/media/media/services';
import {
  FindPlatformMenuService,
  FindPlatformMenusService,
} from 'src/domains/navigation/menus/services';
import { ListPlatformThemesService } from 'src/domains/themes/platform-themes/services';
import type { ToolServices } from '../shared/tool.types';

@Injectable()
export class BuildToolServicesService {
  private readonly services: ToolServices;

  constructor(
    findPlatformCourses: FindPlatformCoursesService,
    findPlatformCourse: FindPlatformCourseService,
    getCourseOutline: GetCourseOutlineService,
    createCourse: CreateCourseService,
    findPlatformInstructors: FindPlatformInstructorsService,
    setCourseInstructors: SetCourseInstructorsService,
    publishCourse: PublishCourseService,
    listPlatformStudents: ListPlatformStudentsService,
    summarizePlatformStudents: SummarizePlatformStudentsService,
    setStudentStatus: SetStudentStatusService,
    findStudentGroups: FindStudentGroupsService,
    findStudentGroup: FindStudentGroupService,
    findJoinCodes: FindJoinCodesService,
    createJoinCode: CreateJoinCodeService,
    listPlatformOrders: ListPlatformOrdersService,
    findPlatformOrder: FindPlatformOrderService,
    summarizePlatformOrders: SummarizePlatformOrdersService,
    reviewOrder: ReviewOrderService,
    findPlatformOffers: FindPlatformOffersService,
    findPlatformCertificates: FindPlatformCertificatesService,
    findPlatformMedia: FindPlatformMediaService,
    getPlatformMediaUsage: GetPlatformMediaUsageService,
    findPlatformMenus: FindPlatformMenusService,
    findPlatformMenu: FindPlatformMenuService,
    listPlatformThemes: ListPlatformThemesService,
    getPlatformAnalyticsPeriod: GetPlatformAnalyticsPeriodService,
    getPlatformHealth: GetPlatformHealthService,
    findPlatformInsights: FindPlatformInsightsService,
    generatePlatformInsight: GeneratePlatformInsightService,
    findPlatformCoupons: FindPlatformCouponsService,
    saveCoupon: SaveCouponService,
    findBlogPosts: FindBlogPostsService,
    createBlogPost: CreateBlogPostService,
    findAtRiskStudents: FindAtRiskStudentsService,
    findAbandonedCheckouts: FindAbandonedCheckoutsService,
    sendStudentNudges: SendStudentNudgesService,
    retentionSettings: RetentionSettingsService,
    findExams: FindExamsService,
    getExamStats: GetExamStatsService,
    findPaperOverview: FindPaperOverviewService,
    findPlatformAccountNames: FindPlatformAccountNamesService,
  ) {
    this.services = {
      findPlatformCourses,
      findPlatformCourse,
      getCourseOutline,
      createCourse,
      findPlatformInstructors,
      setCourseInstructors,
      publishCourse,
      listPlatformStudents,
      summarizePlatformStudents,
      setStudentStatus,
      findStudentGroups,
      findStudentGroup,
      findJoinCodes,
      createJoinCode,
      listPlatformOrders,
      findPlatformOrder,
      summarizePlatformOrders,
      reviewOrder,
      findPlatformOffers,
      findPlatformCertificates,
      findPlatformMedia,
      getPlatformMediaUsage,
      findPlatformMenus,
      findPlatformMenu,
      listPlatformThemes,
      getPlatformAnalyticsPeriod,
      getPlatformHealth,
      findPlatformInsights,
      generatePlatformInsight,
      findPlatformCoupons,
      saveCoupon,
      findBlogPosts,
      createBlogPost,
      findAtRiskStudents,
      findAbandonedCheckouts,
      sendStudentNudges,
      retentionSettings,
      findExams,
      getExamStats,
      findPaperOverview,
      findPlatformAccountNames,
    };
  }

  execute(): ToolServices {
    return this.services;
  }
}
