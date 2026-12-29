import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { ApiCourse } from '../models/course.model';

@Resolver(() => ApiCourse)
export class CourseCoverResolver {
  constructor(private readonly resolveMediaUrlsService: ResolveMediaUrlsService) {}

  @ResolveField(() => String, { name: 'coverUrl', nullable: true, description: 'رابط صورة الغلاف للعرض في اللوحة' })
  async coverUrl(@Parent() course: ApiCourse): Promise<string | null> {
    if (!course.cover?.startsWith('media://')) return null;
    const url = await this.resolveMediaUrlsService.execute(course.cover);
    return url && url !== course.cover ? url : null;
  }
}
