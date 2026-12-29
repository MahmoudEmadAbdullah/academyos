import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { CountPlatformsStudentsService } from 'src/domains/accounts/platform-accounts/services';
import { SummarizePlatformsRevenueService } from 'src/domains/commerce/orders/services';
import { CountPlatformsCoursesService } from 'src/domains/courses/courses/services';
import { FindPlatformsByUserService } from 'src/domains/platforms/platforms/services';
import { SummarizePlatformThemesService } from 'src/domains/themes/platform-themes/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiPlatformListResponse } from '../models/platform.model';

@Resolver()
export class MyPlatformsQuery {
  constructor(
    private readonly findPlatformsByUserService: FindPlatformsByUserService,
    private readonly summarizePlatformThemesService: SummarizePlatformThemesService,
    private readonly countPlatformsStudentsService: CountPlatformsStudentsService,
    private readonly countPlatformsCoursesService: CountPlatformsCoursesService,
    private readonly summarizePlatformsRevenueService: SummarizePlatformsRevenueService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiPlatformListResponse, { name: 'myPlatforms', description: 'المنصات اللي أنا عضو فيها' })
  async myPlatforms(@CurrentUser('_id') userId: string) {
    const platforms = await this.findPlatformsByUserService.execute(userId);
    const ids = platforms.map((platform) => String(platform._id));

    const [themes, students, courses, revenue] = await Promise.all([
      this.summarizePlatformThemesService.execute(ids),
      this.countPlatformsStudentsService.execute(ids),
      this.countPlatformsCoursesService.execute(ids),
      this.summarizePlatformsRevenueService.execute(
        platforms.filter((platform) => String(platform.owner) === String(userId)).map((platform) => String(platform._id)),
      ),
    ]);

    const data = platforms.map((platform) => {
      const id = String(platform._id);
      const isOwner = String(platform.owner) === String(userId);
      return {
        ...platform.toObject({ virtuals: true }),
        theme: themes.get(id) ?? null,
        stats: {
          students: students.get(id) ?? 0,
          courses: courses.get(id) ?? 0,
          revenue30dMinor: isOwner ? (revenue.get(id) ?? 0) : null,
        },
      };
    });

    return { success: true, message: 'تم جلب المنصات', data };
  }
}
